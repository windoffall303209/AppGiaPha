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

async function sha256(value: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, value);
}

function formPart(body: unknown, name: string) {
  const parts = (body as any)?._parts as Array<[string, any]> | undefined;
  return parts?.find(([partName]) => partName === name)?.[1];
}

function uploadedFileUrl(body: unknown, fieldName: string) {
  const part = formPart(body, fieldName);
  return typeof part === 'string' ? part : part?.uri;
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
    return { message: 'Logged out' };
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
    return { message: 'Password has been changed' };
  }

  if (path === '/auth/forgot-password' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const response = {
      message: 'If the email exists, a password reset token has been created',
    };
    const user = await db.getFirstAsync<Row>(
      'SELECT * FROM users WHERE lower(email) = ?',
      email,
    );
    if (!user) return response;
    const resetToken = Crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    await db.runAsync(
      `INSERT INTO password_reset_tokens (
        "userId", "tokenHash", "expiresAt", "createdAt"
      ) VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
      user.id,
      await sha256(resetToken),
      expiresAt,
    );
    return { ...response, resetToken, expiresAt };
  }

  if (path === '/auth/reset-password' && method === 'POST') {
    const resetToken = String(body.resetToken ?? '').trim();
    const newPassword = String(body.newPassword ?? '');
    if (!resetToken || newPassword.length < 6) {
      fail(400, 'Reset token hoặc mật khẩu mới không hợp lệ.');
    }
    const token = await db.getFirstAsync<Row>(
      `SELECT * FROM password_reset_tokens
       WHERE "tokenHash" = ? AND "usedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP`,
      await sha256(resetToken),
    );
    if (!token) fail(400, 'Invalid or expired reset token');
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(
        'UPDATE users SET "passwordHash" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?',
        await hashLocalPassword(newPassword),
        token.userId,
      );
      await transaction.runAsync(
        'UPDATE password_reset_tokens SET "usedAt" = CURRENT_TIMESTAMP WHERE id = ?',
        token.id,
      );
      await transaction.runAsync(
        'UPDATE refresh_tokens SET "revokedAt" = CURRENT_TIMESTAMP WHERE "userId" = ? AND "revokedAt" IS NULL',
        token.userId,
      );
    });
    return { message: 'Password has been reset' };
  }

  return null;
}

async function handleFamilies(
  db: SQLiteDatabase,
  path: string,
  method: HttpMethod,
  body: Row,
  userId: number,
  query: URLSearchParams,
) {
  if (path === '/families' && method === 'POST') {
    const result = await db.runAsync(
      `INSERT INTO families (
        name, "originPlace", description, generations, "membersCount",
        "coverImageUrl", "coverImagePublicId", "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, 1, 0, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      String(body.name ?? '').trim(),
      body.originPlace ?? null,
      body.description ?? null,
      body.coverImageUrl ?? null,
      body.coverImagePublicId ?? null,
    );
    return rowOr404(db, 'families', Number(result.lastInsertRowId));
  }

  const familyMemberMatch = path.match(/^\/families\/(\d+)\/members\/(\d+)$/);
  if (familyMemberMatch && method === 'GET') {
    const familyId = Number(familyMemberMatch[1]);
    const memberId = Number(familyMemberMatch[2]);
    const member = await db.getFirstAsync<Row>(
      'SELECT * FROM members WHERE id = ? AND "familyId" = ?',
      memberId,
      familyId,
    );
    if (!member) fail(404, `Member ${memberId} not found in family ${familyId}`);
    return member;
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
        "currentAddress", "avatarUrl", "avatarPublicId", education, occupation, biography, note,
        "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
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
      body.avatarPublicId ?? null,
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

  const collectionMatch = path.match(/^\/families\/(\d+)\/(events|posts|honors|albums|edit-requests)$/);
  if (collectionMatch) {
    const familyId = Number(collectionMatch[1]);
    const resource = collectionMatch[2];
    await rowOr404(db, 'families', familyId);
    if (method === 'GET') {
      const includeDeleted = query.get('includeDeleted') === 'true';
      const status = query.get('status')?.toUpperCase();
      const visibility = query.get('visibility')?.toUpperCase();
      const deletedClause = includeDeleted ? '' : 'AND "deletedAt" IS NULL';
      if (resource === 'events') {
        return db.getAllAsync<Row>(
          `SELECT * FROM events WHERE "familyId" = ? ${deletedClause}
           AND (? IS NULL OR status = ?)
           AND (? IS NULL OR visibility = ?)
           AND (? IS NULL OR "eventType" = ?)
           ORDER BY "startAt"`,
          familyId, status ?? null, status ?? null, visibility ?? null, visibility ?? null,
          query.get('eventType') ?? null, query.get('eventType') ?? null,
        );
      }
      if (resource === 'posts') {
        return (await db.getAllAsync<Row>(
          `SELECT * FROM posts WHERE "familyId" = ? ${deletedClause}
           AND (? IS NULL OR status = ?)
           AND (? IS NULL OR visibility = ?)
           ORDER BY "createdAt" DESC`,
          familyId, status ?? null, status ?? null, visibility ?? null, visibility ?? null,
        )).map(hydratePost);
      }
      if (resource === 'honors') {
        const memberId = query.get('memberId');
        const honorType = query.get('honorType');
        return db.getAllAsync<Row>(
          `SELECT * FROM honors WHERE "familyId" = ? ${deletedClause}
           AND (? IS NULL OR "memberId" = ?)
           AND (? IS NULL OR status = ?)
           AND (? IS NULL OR "honorType" = ?)
           ORDER BY "displayOrder", "createdAt" DESC`,
          familyId, memberId, memberId, status ?? null, status ?? null,
          honorType, honorType,
        );
      }
      if (resource === 'albums') {
        return db.getAllAsync<Row>(
          `SELECT * FROM albums WHERE "familyId" = ? ${deletedClause}
           AND (? IS NULL OR status = ?)
           AND (? IS NULL OR visibility = ?)
           ORDER BY "createdAt" DESC`,
          familyId, status ?? null, status ?? null, visibility ?? null, visibility ?? null,
        );
      }
      return (await db.getAllAsync<Row>(
        `SELECT * FROM edit_requests WHERE "familyId" = ?
         AND (? IS NULL OR status = ?) ORDER BY "createdAt" DESC`,
        familyId, status ?? null, status ?? null,
      )).map(hydrateEditRequest);
    }
    if (method === 'POST') {
      if (resource === 'events') {
        const result = await db.runAsync(
          `INSERT INTO events (
            "familyId", "createdById", "relatedMemberId", title, description,
            "eventType", status, visibility, "startAt", "endAt", location,
            "coverImageUrl", "coverImagePublicId", "isRecurring", "recurrenceRule", "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.relatedMemberId ?? null, body.title, body.description ?? null,
          body.eventType ?? 'OTHER', body.status ?? 'UPCOMING', body.visibility ?? 'FAMILY',
          body.startAt, body.endAt ?? null, body.location ?? null, body.coverImageUrl ?? null,
          body.coverImagePublicId ?? null,
          body.isRecurring ? 1 : 0, body.recurrenceRule ?? null,
        );
        return rowOr404(db, 'events', Number(result.lastInsertRowId));
      }
      if (resource === 'posts') {
        const result = await db.runAsync(
          `INSERT INTO posts (
            "familyId", "authorId", title, slug, summary, content, category, status,
            visibility, "thumbnailUrl", "thumbnailPublicId", "publishedAt", "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.title, body.slug ?? null, body.summary ?? null,
          JSON.stringify(body.content ?? []), body.category ?? null, body.status ?? 'DRAFT',
          body.visibility ?? 'FAMILY', body.thumbnailUrl ?? body.coverImage ?? null,
          body.thumbnailPublicId ?? body.coverImagePublicId ?? null, body.publishedAt ?? null,
        );
        return hydratePost(await rowOr404(db, 'posts', Number(result.lastInsertRowId)));
      }
      if (resource === 'honors') {
        const result = await db.runAsync(
          `INSERT INTO honors (
            "familyId", "memberId", "createdById", title, "honorType",
            description, achievement, "imageUrl", "imagePublicId", "documentUrl",
            "awardedAt", "startAt", "endAt", status, "displayOrder",
            "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, body.memberId, userId, body.title, body.honorType ?? 'OTHER',
          body.description ?? null, body.achievement ?? null, body.imageUrl ?? null,
          body.imagePublicId ?? null, body.documentUrl ?? null, body.awardedAt ?? null,
          body.startAt ?? null, body.endAt ?? null, body.status ?? 'ACTIVE',
          body.displayOrder ?? 0,
        );
        return rowOr404(db, 'honors', Number(result.lastInsertRowId));
      }
      if (resource === 'albums') {
        const result = await db.runAsync(
          `INSERT INTO albums (
            "familyId", "createdById", title, description, "coverImage", visibility,
            "coverImagePublicId", status, "createdAt", "updatedAt"
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          familyId, userId, body.title, body.description ?? null, body.coverImage ?? null,
          body.visibility ?? 'INTERNAL', body.coverImagePublicId ?? null, body.status ?? 'VISIBLE',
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

  const familyCoverMatch = path.match(/^\/families\/(\d+)\/cover-image$/);
  if (familyCoverMatch && method === 'POST') {
    const familyId = Number(familyCoverMatch[1]);
    const url = uploadedFileUrl(body, 'image');
    if (!url) fail(400, 'Image file is required');
    return updateById(db, 'families', familyId, {
      coverImageUrl: url,
      coverImagePublicId: null,
    }, ['coverImageUrl', 'coverImagePublicId']);
  }

  const familyMatch = path.match(/^\/families\/(\d+)$/);
  if (familyMatch) {
    const familyId = Number(familyMatch[1]);
    if (method === 'GET') return rowOr404(db, 'families', familyId);
    if (method === 'PATCH') {
      return updateById(db, 'families', familyId, body, [
        'name', 'originPlace', 'description', 'generations', 'membersCount', 'coverImageUrl',
        'coverImagePublicId',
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
  query: URLSearchParams,
) {
  if (path === '/users' && method === 'GET') {
    const users = await db.getAllAsync<Row>('SELECT * FROM users ORDER BY id');
    return users.map(userPayload);
  }
  if (path === '/users' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!email || password.length < 6) fail(400, 'Email hoặc mật khẩu không hợp lệ.');
    const existing = await db.getFirstAsync('SELECT id FROM users WHERE lower(email) = ?', email);
    if (existing) fail(409, 'Email đã tồn tại.');
    const result = await db.runAsync(
      `INSERT INTO users (email, "passwordHash", name, "createdAt", "updatedAt")
       VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      email, await hashLocalPassword(password), body.name ?? null,
    );
    return userPayload(await rowOr404(db, 'users', Number(result.lastInsertRowId)));
  }

  const userEmailMatch = path.match(/^\/users\/email\/(.+)$/);
  if (userEmailMatch && method === 'GET') {
    const email = decodeURIComponent(userEmailMatch[1]).trim().toLowerCase();
    const user = await db.getFirstAsync<Row>('SELECT * FROM users WHERE lower(email) = ?', email);
    if (!user) fail(404, `User with email ${email} not found`);
    return userPayload(user);
  }

  const userMatch = path.match(/^\/users\/(\d+)$/);
  if (userMatch) {
    const userIdToManage = Number(userMatch[1]);
    if (method === 'GET') return userPayload(await rowOr404(db, 'users', userIdToManage));
    if (method === 'PATCH') {
      const row = await updateById(db, 'users', userIdToManage, body, ['email', 'name']);
      return userPayload(row);
    }
    if (method === 'DELETE') {
      const row = userPayload(await rowOr404(db, 'users', userIdToManage));
      await db.runAsync('DELETE FROM users WHERE id = ?', userIdToManage);
      return row;
    }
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
    if (method === 'GET') return rowOr404(db, 'members', memberId);
    if (method === 'PATCH') {
      return updateById(db, 'members', memberId, body, [
        'fullName', 'otherName', 'gender', 'generation', 'role', 'dateOfBirth',
        'isDeceased', 'isInLaw', 'dateOfDeath', 'placeOfBirth', 'currentAddress',
        'avatarUrl', 'avatarPublicId', 'education', 'occupation', 'biography', 'note',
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

  const memberAvatarMatch = path.match(/^\/members\/(\d+)\/avatar$/);
  if (memberAvatarMatch && method === 'POST') {
    const memberId = Number(memberAvatarMatch[1]);
    const url = uploadedFileUrl(body, 'image');
    if (!url) fail(400, 'Image file is required');
    return updateById(db, 'members', memberId, {
      avatarUrl: url,
      avatarPublicId: null,
    }, ['avatarUrl', 'avatarPublicId']);
  }

  const resourceMatch = path.match(/^\/(events|posts|honors|albums)\/(\d+)$/);
  if (resourceMatch) {
    const resource = resourceMatch[1];
    const id = Number(resourceMatch[2]);
    if (resource === 'events') {
      if (method === 'GET') return rowOr404(db, 'events', id);
      if (method === 'PATCH') return updateById(db, 'events', id, body, [
        'relatedMemberId', 'title', 'description', 'eventType', 'status', 'visibility',
        'startAt', 'endAt', 'location', 'coverImageUrl', 'coverImagePublicId',
        'isRecurring', 'recurrenceRule',
      ]);
      if (method === 'DELETE') {
        await db.runAsync('UPDATE events SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
    if (resource === 'posts') {
      if (method === 'GET') return hydratePost(await rowOr404(db, 'posts', id));
      if (method === 'PATCH') {
        return hydratePost(await updateById(db, 'posts', id, body, [
          'title', 'slug', 'summary', 'content', 'category', 'status', 'visibility',
          'thumbnailUrl', 'thumbnailPublicId', 'publishedAt',
        ]));
      }
      if (method === 'DELETE') {
        await db.runAsync('UPDATE posts SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
    if (resource === 'honors') {
      if (method === 'GET') return rowOr404(db, 'honors', id);
      if (method === 'PATCH') return updateById(db, 'honors', id, body, [
        'memberId', 'title', 'honorType', 'description', 'achievement',
        'imageUrl', 'imagePublicId', 'documentUrl', 'awardedAt', 'startAt',
        'endAt', 'status', 'displayOrder',
      ]);
      if (method === 'DELETE') {
        await db.runAsync('UPDATE honors SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', id);
        return undefined;
      }
    }
    if (resource === 'albums') {
      if (method === 'GET') {
        const includeDeletedMedia = query.get('includeDeletedMedia') === 'true';
        return {
          ...(await rowOr404(db, 'albums', id)),
          media: await db.getAllAsync<Row>(
            `SELECT * FROM album_media WHERE "albumId" = ?
             ${includeDeletedMedia ? '' : 'AND "deletedAt" IS NULL'}
             ORDER BY "uploadedAt"`,
            id,
          ),
        };
      }
      if (method === 'PATCH') {
        const album = await updateById(db, 'albums', id, body, [
          'title', 'description', 'coverImage', 'coverImagePublicId',
          'visibility', 'status', 'notifiedAt',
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

  const restoreMatch = path.match(/^\/(events|posts|honors|albums)\/(\d+)\/restore$/);
  if (restoreMatch && method === 'PATCH') {
    const table = restoreMatch[1];
    const id = Number(restoreMatch[2]);
    await rowOr404(db, table, id);
    await db.runAsync(
      `UPDATE ${table} SET "deletedAt" = NULL, "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?`,
      id,
    );
    const row = await rowOr404(db, table, id);
    return table === 'posts' ? hydratePost(row) : row;
  }

  const entityImageMatch = path.match(/^\/(events|honors|albums)\/(\d+)\/(cover-image|image)$/);
  if (entityImageMatch && method === 'POST') {
    const [, resource, rawId] = entityImageMatch;
    const id = Number(rawId);
    const url = uploadedFileUrl(body, 'image');
    if (!url) fail(400, 'Image file is required');
    if (resource === 'events') {
      return updateById(db, 'events', id, { coverImageUrl: url, coverImagePublicId: null }, [
        'coverImageUrl', 'coverImagePublicId',
      ]);
    }
    if (resource === 'honors') {
      return updateById(db, 'honors', id, { imageUrl: url, imagePublicId: null }, [
        'imageUrl', 'imagePublicId',
      ]);
    }
    return updateById(db, 'albums', id, { coverImage: url, coverImagePublicId: null }, [
      'coverImage', 'coverImagePublicId',
    ]);
  }

  const albumMediaUploadMatch = path.match(/^\/albums\/(\d+)\/media\/uploads$/);
  if (albumMediaUploadMatch && method === 'POST') {
    const albumId = Number(albumMediaUploadMatch[1]);
    await rowOr404(db, 'albums', albumId);
    const filePart = formPart(body, 'file');
    const url = uploadedFileUrl(body, 'file');
    if (!url) fail(400, 'Media file is required');
    const mimeType = String(filePart?.type ?? 'image/jpeg');
    const result = await db.runAsync(
      `INSERT INTO album_media (
        "albumId", type, url, "thumbnailUrl", "cloudinaryPublicId", "fileName",
        description, "uploadedById", "uploadedAt"
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
      albumId, mimeType.startsWith('video/') ? 'VIDEO' : 'IMAGE', url,
      mimeType.startsWith('video/') ? null : url,
      filePart?.name ?? `media-${Date.now()}`,
      formPart(body, 'description') ?? null, userId, new Date().toISOString(),
    );
    return rowOr404(db, 'album_media', Number(result.lastInsertRowId));
  }

  const albumMediaRestoreMatch = path.match(/^\/albums\/(\d+)\/media\/(\d+)\/restore$/);
  if (albumMediaRestoreMatch && method === 'PATCH') {
    const albumId = Number(albumMediaRestoreMatch[1]);
    const mediaId = Number(albumMediaRestoreMatch[2]);
    const media = await rowOr404(db, 'album_media', mediaId);
    if (Number(media.albumId) !== albumId) fail(404, 'Album media not found');
    await db.runAsync(
      'UPDATE album_media SET "deletedAt" = NULL WHERE id = ?',
      mediaId,
    );
    return rowOr404(db, 'album_media', mediaId);
  }

  const albumMediaMatch = path.match(/^\/albums\/(\d+)\/media(?:\/(\d+))?$/);
  if (albumMediaMatch) {
    const albumId = Number(albumMediaMatch[1]);
    const mediaId = albumMediaMatch[2] ? Number(albumMediaMatch[2]) : undefined;
    if (!mediaId && method === 'POST') {
      const result = await db.runAsync(
        `INSERT INTO album_media (
          "albumId", type, url, "thumbnailUrl", "cloudinaryPublicId", "fileName", description,
          "uploadedById", "uploadedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        albumId, body.type ?? 'IMAGE', body.url, body.thumbnailUrl ?? null,
        body.cloudinaryPublicId ?? null, body.fileName ?? `media-${Date.now()}`, body.description ?? null,
        userId, new Date().toISOString(),
      );
      return rowOr404(db, 'album_media', Number(result.lastInsertRowId));
    }
    if (mediaId && method === 'PATCH') {
      return updateById(db, 'album_media', mediaId, body, [
        'type', 'url', 'thumbnailUrl', 'cloudinaryPublicId', 'fileName', 'description',
      ]);
    }
    if (mediaId && method === 'DELETE') {
      await db.runAsync('UPDATE album_media SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = ?', mediaId);
      return undefined;
    }
  }

  const editRequestMatch = path.match(/^\/edit-requests\/(\d+)$/);
  if (editRequestMatch) {
    const requestId = Number(editRequestMatch[1]);
    if (method === 'GET') {
      return hydrateEditRequest(await rowOr404(db, 'edit_requests', requestId));
    }
    if (method === 'DELETE') {
      const row = hydrateEditRequest(await rowOr404(db, 'edit_requests', requestId));
      await db.runAsync('DELETE FROM edit_requests WHERE id = ?', requestId);
      return { deleted: true, id: row.id };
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
        `UPDATE edit_requests SET status = ?, "reviewedBy" = ?, "adminNote" = ?,
         "reviewedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP WHERE id = ?`,
        approve ? 'APPROVED' : 'REJECTED', body.reviewedBy ?? 'Admin',
        body.adminNote ?? null, request.id,
      );
    });
    return hydrateEditRequest(await rowOr404(db, 'edit_requests', Number(request.id)));
  }

  if (path === '/posts/uploads/images' && method === 'POST') {
    const uri = uploadedFileUrl(body, 'image');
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
  const [rawPathname, rawQuery = ''] = rawPath.split('?', 2);
  const path = `/${rawPathname.replace(/^\/+/, '')}`;
  const query = new URLSearchParams(rawQuery);
  const method = options.method ?? 'GET';
  const body = objectBody(options.body);

  if (path === '/' && method === 'GET') {
    return 'Hello World!' as T;
  }

  if (path.startsWith('/auth/')) {
    const authResult = await handleAuth(db, path, method, body, options.session);
    if (authResult !== null) return authResult as T;
  }

  const userId = requiredUserId(options.session);
  const familyResult = await handleFamilies(db, path, method, body, userId, query);
  if (familyResult !== null) return familyResult as T;
  const resourceResult = await handleResources(db, path, method, body, userId, query);
  if (resourceResult !== null) return resourceResult as T;

  fail(404, 'Tính năng này chưa được hỗ trợ.');
}
