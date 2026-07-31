import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase, SQLiteBindValue } from 'expo-sqlite';

import { getLocalDatabase, hashLocalPassword } from './localDatabase';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface LocalApiSession {
  user?: { id: number };
}

export interface LocalApiRequestOptions {
  method?: HttpMethod;
  body?: unknown;
  session?: LocalApiSession | null;
}

export class LocalApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'LocalApiError';
  }
}

type Row = Record<string, any>;

function fail(status: number, message: string): never {
  throw new LocalApiError(message, status, { message });
}

function objectBody(body: unknown): Row {
  return body && typeof body === 'object' ? (body as Row) : {};
}

function requiredUserId(session?: LocalApiSession | null) {
  const userId = session?.user?.id;
  if (!userId) fail(401, 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.');
  return userId;
}

function parseJson(value: unknown, fallback: unknown) {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function hydratePost(row: Row): Row {
  return { ...row, content: parseJson(row.content, []) };
}

function hydrateEditRequest(row: Row): Row {
  return { ...row, changes: parseJson(row.changes, {}) };
}

async function rowOr404(
  db: SQLiteDatabase,
  table: string,
  id: number,
) {
  const row = await db.getFirstAsync<Row>(
    `SELECT * FROM ${table} WHERE id = ?`,
    id,
  );
  if (!row) fail(404, `Không tìm thấy dữ liệu ${table} có mã ${id}.`);
  return row;
}

function userPayload(row: Row) {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function createSession(db: SQLiteDatabase, user: Row) {
  const accessToken = `local-access-${user.id}-${Crypto.randomUUID()}`;
  const refreshToken = `local-refresh-${user.id}-${Crypto.randomUUID()}`;
  const tokenHash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    refreshToken,
  );
  const refreshTokenExpiresAt = new Date(
    Date.now() + 30 * 24 * 60 * 60 * 1000,
  ).toISOString();
  await db.runAsync(
    `INSERT INTO refresh_tokens (
      "userId", "tokenHash", "expiresAt", "createdAt", "updatedAt"
    ) VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    user.id,
    tokenHash,
    refreshTokenExpiresAt,
  );
  return {
    accessToken,
    refreshToken,
    refreshTokenExpiresAt,
    user: userPayload(user),
  };
}

async function updateById(
  db: SQLiteDatabase,
  table: string,
  id: number,
  body: Row,
  allowedFields: readonly string[],
) {
  const tablesWithUpdatedAt = new Set([
    'users',
    'families',
    'members',
    'marriages',
    'refresh_tokens',
    'posts',
    'events',
    'honors',
    'edit_requests',
    'albums',
  ]);
  const fields = allowedFields.filter((field) => body[field] !== undefined);
  if (fields.length) {
    const assignments = fields.map((field) => `"${field}" = ?`);
    if (tablesWithUpdatedAt.has(table) && !fields.includes('updatedAt')) {
      assignments.push('"updatedAt" = CURRENT_TIMESTAMP');
    }
    const values = fields.map((field) => {
      const value = body[field];
      if (typeof value === 'boolean') return value ? 1 : 0;
      if (field === 'content' || field === 'changes') {
        return JSON.stringify(value);
      }
      return value as SQLiteBindValue;
    });
    await db.runAsync(
      `UPDATE ${table} SET ${assignments.join(', ')} WHERE id = ?`,
      ...values,
      id,
    );
  }
  return rowOr404(db, table, id);
}

async function handleAuth(
  db: SQLiteDatabase,
  path: string,
  method: HttpMethod,
  body: Row,
  session?: LocalApiSession | null,
) {
  if (path === '/auth/login' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const user = await db.getFirstAsync<Row>(
      'SELECT * FROM users WHERE lower(email) = ?',
      email,
    );
    const passwordHash = await hashLocalPassword(String(body.password ?? ''));
    if (!user || user.passwordHash !== passwordHash) {
      fail(401, 'Email hoặc mật khẩu không chính xác.');
    }
    return createSession(db, user);
  }

  if (path === '/auth/register' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      fail(400, 'Email hoặc mật khẩu không hợp lệ.');
    }
    const existing = await db.getFirstAsync('SELECT id FROM users WHERE lower(email) = ?', email);
    if (existing) fail(409, 'Email đã tồn tại.');
    const passwordHash = await hashLocalPassword(password);
    const result = await db.runAsync(
      `INSERT INTO users (email, "passwordHash", name, "createdAt", "updatedAt")
       VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      email,
      passwordHash,
      String(body.name ?? email.split('@')[0]),
    );
    const user = await rowOr404(db, 'users', Number(result.lastInsertRowId));
    return createSession(db, user);
  }

  if (path === '/auth/me' && method === 'GET') {
    return userPayload(await rowOr404(db, 'users', requiredUserId(session)));
  }

  if (path === '/auth/refresh-token' && method === 'POST') {
    const refreshToken = String(body.refreshToken ?? '');
    const tokenHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      refreshToken,
    );
    const token = await db.getFirstAsync<Row>(
      `SELECT * FROM refresh_tokens
       WHERE "tokenHash" = ? AND "revokedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP`,
      tokenHash,
    );
    if (!token) fail(401, 'Refresh token không hợp lệ hoặc đã hết hạn.');
    await db.runAsync(
      'UPDATE refresh_tokens SET "revokedAt" = CURRENT_TIMESTAMP WHERE id = ?',
      token.id,
    );
    return createSession(db, await rowOr404(db, 'users', Number(token.userId)));
  }

  if (path === '/auth/logout' && method === 'POST') {
    const refreshToken = String(body.refreshToken ?? '');
    if (refreshToken) {
      const tokenHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        refreshToken,
      );
      await db.runAsync(
        'UPDATE refresh_tokens SET "revokedAt" = CURRENT_TIMESTAMP WHERE "tokenHash" = ?',
        tokenHash,
      );
    }
    return undefined;
  }

  if (path === '/auth/change-password' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const user = await db.getFirstAsync<Row>('SELECT * FROM users WHERE lower(email) = ?', email);
    const currentHash = await hashLocalPassword(String(body.currentPassword ?? ''));
    if (!user || user.passwordHash !== currentHash) {
      fail(401, 'Mật khẩu hiện tại không chính xác.');
    }
    const newPassword = String(body.newPassword ?? '');
    if (newPassword.length < 6) fail(400, 'Mật khẩu mới phải có ít nhất 6 ký tự.');
    await db.runAsync(
      'UPDATE users SET "passwordHash" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?',
      await hashLocalPassword(newPassword),
      user.id,
    );
    return { success: true };
  }

  return null;
}

async function handleFamilies(
  db: SQLiteDatabase,
  path: string,
  method: HttpMethod,
  body: Row,
  userId: number,
) {
  if (path === '/families' && method === 'POST') {
    const result = await db.runAsync(
      `INSERT INTO families (
        name, "originPlace", description, generations, "membersCount",
        "coverImageUrl", "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, 1, 0, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      String(body.name ?? '').trim(),
      body.originPlace ?? null,
      body.description ?? null,
      body.coverImageUrl ?? null,
    );
    return rowOr404(db, 'families', Number(result.lastInsertRowId));
  }

  const workspaceMatch = path.match(/^\/families\/(\d+)\/members$/);
  if (workspaceMatch && method === 'GET') {
    const familyId = Number(workspaceMatch[1]);
    return {
      family: await rowOr404(db, 'families', familyId),
      members: await db.getAllAsync<Row>(
        'SELECT * FROM members WHERE "familyId" = ? ORDER BY generation, id',
        familyId,
      ),
      parentChildRelations: await db.getAllAsync<Row>(
        `SELECT relation.* FROM parent_child_relations relation
         JOIN members child ON child.id = relation."childId"
         WHERE child."familyId" = ? ORDER BY relation.id`,
        familyId,
      ),
      marriages: await db.getAllAsync<Row>(
        `SELECT marriage.* FROM marriages marriage
         JOIN members member ON member.id = marriage."memberAId"
         WHERE member."familyId" = ? ORDER BY marriage.id`,
        familyId,
      ),
    };
  }
  if (workspaceMatch && method === 'POST') {
    const familyId = Number(workspaceMatch[1]);
    await rowOr404(db, 'families', familyId);
    const result = await db.runAsync(
      `INSERT INTO members (
        "familyId", "fullName", "otherName", gender, generation, role,
        "dateOfBirth", "isDeceased", "isInLaw", "dateOfDeath", "placeOfBirth",
        "currentAddress", "avatarUrl", education, occupation, biography, note,
        "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      familyId,
      body.fullName,
      body.otherName ?? null,
      body.gender ?? 'unknown',
      body.generation ?? null,
      body.role ?? null,
      body.dateOfBirth ?? null,
      body.isDeceased ? 1 : 0,
      body.isInLaw ? 1 : 0,
      body.dateOfDeath ?? null,
      body.placeOfBirth ?? null,
      body.currentAddress ?? null,
      body.avatarUrl ?? null,
      body.education ?? null,
      body.occupation ?? null,
      body.biography ?? null,
      body.note ?? null,
    );
    await db.runAsync(
      `UPDATE families SET "membersCount" = (
        SELECT COUNT(*) FROM members WHERE "familyId" = ?
      ), "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?`,
      familyId,
      familyId,
    );
    return rowOr404(db, 'members', Number(result.lastInsertRowId));
  }

  const collectionMatch = path.match(/^\/families\/(\d+)\/(events|posts|albums|edit-requests)$/);
  if (collectionMatch) {
    const familyId = Number(collectionMatch[1]);
    const resource = collectionMatch[2];
    await rowOr404(db, 'families', familyId);
    if (method === 'GET') {
      if (resource === 'events') {
        return db.getAllAsync<Row>(
          'SELECT * FROM events WHERE "familyId" = ? AND "deletedAt" IS NULL ORDER BY "startAt"',
          familyId,
        );
      }
      if (resource === 'posts') {
        return (await db.getAllAsync<Row>(
          'SELECT * FROM posts WHERE "familyId" = ? AND "deletedAt" IS NULL ORDER BY "createdAt" DESC',
          familyId,
        )).map(hydratePost);
      }
      if (resource === 'albums') {
        return db.getAllAsync<Row>(
          'SELECT * FROM albums WHERE "familyId" = ? AND "deletedAt" IS NULL ORDER BY "createdAt" DESC',
          familyId,
        );
      }
      return (await db.getAllAsync<Row>(
        'SELECT * FROM edit_requests WHERE "familyId" = ? ORDER BY "createdAt" DESC',
        familyId,
      )).map(hydrateEditRequest);
    }
    if (method === 'POST') {
      if (resource === 'events') {
        const result = await db.runAsync(
          `INSERT INTO events (
            "familyId", "createdById", "relatedMemberId", title, description,
            "eventType", status, visibility, "startAt", "endAt", location,
            "coverImageUrl", "isRecurring", "recurrenceRule", "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.relatedMemberId ?? null, body.title, body.description ?? null,
          body.eventType ?? 'OTHER', body.status ?? 'UPCOMING', body.visibility ?? 'FAMILY',
          body.startAt, body.endAt ?? null, body.location ?? null, body.coverImageUrl ?? null,
          body.isRecurring ? 1 : 0, body.recurrenceRule ?? null,
        );
        return rowOr404(db, 'events', Number(result.lastInsertRowId));
      }
      if (resource === 'posts') {
        const result = await db.runAsync(
          `INSERT INTO posts (
            "familyId", "authorId", title, slug, summary, content, category, status,
            visibility, "thumbnailUrl", "publishedAt", "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.title, body.slug ?? null, body.summary ?? null,
          JSON.stringify(body.content ?? []), body.category ?? null, body.status ?? 'DRAFT',
          body.visibility ?? 'FAMILY', body.thumbnailUrl ?? null, body.publishedAt ?? null,
        );
        return hydratePost(await rowOr404(db, 'posts', Number(result.lastInsertRowId)));
      }
      if (resource === 'albums') {
        const result = await db.runAsync(
          `INSERT INTO albums (
            "familyId", "createdById", title, description, "coverImage", visibility,
            status, "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.title, body.description ?? null, body.coverImage ?? null,
          body.visibility ?? 'INTERNAL', body.status ?? 'VISIBLE',
        );
        return { ...(await rowOr404(db, 'albums', Number(result.lastInsertRowId))), media: [] };
      }
      const result = await db.runAsync(
        `INSERT INTO edit_requests (
          "familyId", "targetMemberId", "requestType", status, changes, reason,
          "submittedByName", "submittedByPhone", "createdAt", "updatedAt"
        ) VALUES (?, ?, ?, 'PENDING', ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        familyId, body.targetMemberId, body.requestType ?? 'edit_member',
        JSON.stringify(body.changes ?? {}), body.reason ?? '', body.submittedByName ?? '',
        body.submittedByPhone ?? null,
      );
      return hydrateEditRequest(await rowOr404(db, 'edit_requests', Number(result.lastInsertRowId)));
    }
  }

  const familyMatch = path.match(/^\/families\/(\d+)$/);
  if (familyMatch) {
    const familyId = Number(familyMatch[1]);
    if (method === 'GET') return rowOr404(db, 'families', familyId);
    if (method === 'PATCH') {
      return updateById(db, 'families', familyId, body, [
        'name', 'originPlace', 'description', 'generations', 'membersCount', 'coverImageUrl',
      ]);
    }
    if (method === 'DELETE') {
      await db.runAsync('DELETE FROM families WHERE id = ?', familyId);
      return undefined;
    }
  }
  return null;
}

async function handleResources(
  db: SQLiteDatabase,
  path: string,
  method: HttpMethod,
  body: Row,
  userId: number,
) {
  const userMatch = path.match(/^\/users\/(\d+)$/);
  if (userMatch && method === 'PATCH') {
    const row = await updateById(db, 'users', Number(userMatch[1]), body, ['email', 'name']);
    return userPayload(row);
  }

  if (path === '/parent-child-relations' && method === 'POST') {
    const result = await db.runAsync(
      `INSERT INTO parent_child_relations (
        "parentId", "childId", "relationType", "createdAt"
      ) VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
      body.parentId, body.childId, body.relationType ?? 'parent',
    );
    return rowOr404(db, 'parent_child_relations', Number(result.lastInsertRowId));
  }
  if (path === '/marriages' && method === 'POST') {
    const result = await db.runAsync(
      `INSERT INTO marriages (
        "memberAId", "memberBId", status, "marriedAt", "endedAt", "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      body.memberAId, body.memberBId, body.status ?? 'ACTIVE',
      body.marriedAt ?? null, body.endedAt ?? null,
    );
    return rowOr404(db, 'marriages', Number(result.lastInsertRowId));
  }

  const memberMatch = path.match(/^\/members\/(\d+)$/);
  if (memberMatch) {
    const memberId = Number(memberMatch[1]);
    if (method === 'PATCH') {
      return updateById(db, 'members', memberId, body, [
        'fullName', 'otherName', 'gender', 'generation', 'role', 'dateOfBirth',
        'isDeceased', 'isInLaw', 'dateOfDeath', 'placeOfBirth', 'currentAddress',
        'avatarUrl', 'education', 'occupation', 'biography', 'note',
      ]);
    }
    if (method === 'DELETE') {
      const member = await rowOr404(db, 'members', memberId);
      await db.runAsync('DELETE FROM members WHERE id = ?', memberId);
      await db.runAsync(
        `UPDATE families SET "membersCount" = (
          SELECT COUNT(*) FROM members WHERE "familyId" = ?
        ), "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?`,
        member.familyId, member.familyId,
      );
      return undefined;
    }
  }

  const resourceMatch = path.match(/^\/(events|posts|albums)\/(\d+)$/);
  if (resourceMatch) {
    const resource = resourceMatch[1];
    const id = Number(resourceMatch[2]);
    if (resource === 'events') {
      if (method === 'PATCH') return updateById(db, 'events', id, body, [
        'relatedMemberId', 'title', 'description', 'eventType', 'status', 'visibility',
        'startAt', 'endAt', 'location', 'coverImageUrl', 'isRecurring', 'recurrenceRule',
      ]);
      if (method === 'DELETE') {
        await db.runAsync('UPDATE events SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
    if (resource === 'posts') {
      if (method === 'PATCH') {
        return hydratePost(await updateById(db, 'posts', id, body, [
          'title', 'slug', 'summary', 'content', 'category', 'status', 'visibility',
          'thumbnailUrl', 'publishedAt',
        ]));
      }
      if (method === 'DELETE') {
        await db.runAsync('UPDATE posts SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
    if (resource === 'albums') {
      if (method === 'GET') {
        return {
          ...(await rowOr404(db, 'albums', id)),
          media: await db.getAllAsync<Row>(
            'SELECT * FROM album_media WHERE "albumId" = ? AND "deletedAt" IS NULL ORDER BY "uploadedAt"',
            id,
          ),
        };
      }
      if (method === 'PATCH') {
        const album = await updateById(db, 'albums', id, body, [
          'title', 'description', 'coverImage', 'visibility', 'status', 'notifiedAt',
        ]);
        return {
          ...album,
          media: await db.getAllAsync<Row>(
            'SELECT * FROM album_media WHERE "albumId" = ? AND "deletedAt" IS NULL', id,
          ),
        };
      }
      if (method === 'DELETE') {
        await db.runAsync('UPDATE albums SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
  }

  const albumMediaMatch = path.match(/^\/albums\/(\d+)\/media(?:\/(\d+))?$/);
  if (albumMediaMatch) {
    const albumId = Number(albumMediaMatch[1]);
    const mediaId = albumMediaMatch[2] ? Number(albumMediaMatch[2]) : undefined;
    if (!mediaId && method === 'POST') {
      const result = await db.runAsync(
        `INSERT INTO album_media (
          "albumId", type, url, "thumbnailUrl", "fileName", description,
          "uploadedById", "uploadedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        albumId, body.type ?? 'IMAGE', body.url, body.thumbnailUrl ?? null,
        body.fileName ?? `media-${Date.now()}`, body.description ?? null,
        userId, new Date().toISOString(),
      );
      return rowOr404(db, 'album_media', Number(result.lastInsertRowId));
    }
    if (mediaId && method === 'PATCH') {
      return updateById(db, 'album_media', mediaId, body, ['description']);
    }
    if (mediaId && method === 'DELETE') {
      await db.runAsync('UPDATE album_media SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', mediaId);
      return undefined;
    }
  }

  const reviewMatch = path.match(/^\/edit-requests\/(\d+)\/(approve|reject)$/);
  if (reviewMatch && method === 'PATCH') {
    const request = hydrateEditRequest(
      await rowOr404(db, 'edit_requests', Number(reviewMatch[1])),
    );
    const approve = reviewMatch[2] === 'approve';
    await db.withExclusiveTransactionAsync(async (transaction) => {
      if (approve) {
        const changes = Object.fromEntries(
          Object.entries(request.changes as Row).map(([key, change]) => [
            key,
            (change as Row)?.new,
          ]),
        );
        await updateById(transaction, 'members', Number(request.targetMemberId), changes, [
          'fullName', 'otherName', 'gender', 'generation', 'role', 'dateOfBirth',
          'isDeceased', 'isInLaw', 'dateOfDeath', 'placeOfBirth', 'currentAddress',
          'avatarUrl', 'education', 'occupation', 'biography', 'note',
        ]);
      }
      await transaction.runAsync(
        `UPDATE edit_requests SET status = ?, "reviewedBy" = ?,
         "reviewedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?`,
        approve ? 'APPROVED' : 'REJECTED', body.reviewedBy ?? '', request.id,
      );
    });
    return hydrateEditRequest(await rowOr404(db, 'edit_requests', Number(request.id)));
  }

  if (path === '/posts/uploads/images' && method === 'POST') {
    const parts = (body as any)?._parts as Array<[string, { uri?: string }]> | undefined;
    const uri = parts?.find(([name]) => name === 'image')?.[1]?.uri;
    if (!uri) fail(400, 'Ảnh đã chọn không còn khả dụng.');
    return { url: uri };
  }

  return null;
}

export async function localApiRequest<T>(
  rawPath: string,
  options: LocalApiRequestOptions = {},
): Promise<T> {
  const db = await getLocalDatabase();
  const path = `/${rawPath.replace(/^\/+/, '').split('?')[0]}`;
  const method = options.method ?? 'GET';
  const body = objectBody(options.body);

  if (path.startsWith('/auth/')) {
    const authResult = await handleAuth(db, path, method, body, options.session);
    if (authResult !== null) return authResult as T;
  }

  const userId = requiredUserId(options.session);
  const familyResult = await handleFamilies(db, path, method, body, userId);
  if (familyResult !== null) return familyResult as T;
  const resourceResult = await handleResources(db, path, method, body, userId);
  if (resourceResult !== null) return resourceResult as T;

  fail(404, 'Tính năng này chưa được hỗ trợ.');
}
