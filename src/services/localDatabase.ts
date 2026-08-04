import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'gia_pha_viet_testapp.db';
const DATABASE_VERSION = 3;
const PASSWORD_SALT = 'gia-pha-viet-testapp-v1';
const LEGACY_NGUYEN_DESCRIPTION =
  'Database SQLite độc lập, giữ cấu trúc và tên trường giống dự án web.';
const LEGACY_TRAN_DESCRIPTION =
  'Gia đình mẫu thứ hai để kiểm thử dữ liệu tách biệt theo familyId.';
const NGUYEN_DESCRIPTION =
  'Nơi lưu giữ lịch sử, truyền thống và những câu chuyện của dòng họ Nguyễn.';
const TRAN_DESCRIPTION =
  'Nơi con cháu dòng họ Trần cùng gìn giữ cội nguồn và kết nối các thế hệ.';

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

export async function hashLocalPassword(password: string) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${PASSWORD_SALT}:${password}`,
  );
}

async function createSchema(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      "passwordHash" TEXT NOT NULL,
      name TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS families (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      "originPlace" TEXT,
      description TEXT,
      generations INTEGER NOT NULL DEFAULT 1,
      "membersCount" INTEGER NOT NULL DEFAULT 0,
      "coverImageUrl" TEXT,
      "coverImagePublicId" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "fullName" TEXT NOT NULL,
      "otherName" TEXT,
      gender TEXT NOT NULL DEFAULT 'unknown',
      generation INTEGER,
      role TEXT,
      "dateOfBirth" TEXT,
      "isDeceased" INTEGER NOT NULL DEFAULT 0,
      "isInLaw" INTEGER NOT NULL DEFAULT 0,
      "dateOfDeath" TEXT,
      "placeOfBirth" TEXT,
      "currentAddress" TEXT,
      "avatarUrl" TEXT,
      "avatarPublicId" TEXT,
      education TEXT,
      occupation TEXT,
      biography TEXT,
      note TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parent_child_relations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "parentId" INTEGER NOT NULL,
      "childId" INTEGER NOT NULL,
      "relationType" TEXT NOT NULL DEFAULT 'parent',
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("parentId") REFERENCES members(id) ON DELETE CASCADE,
      FOREIGN KEY ("childId") REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS marriages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "memberAId" INTEGER NOT NULL,
      "memberBId" INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      "marriedAt" TEXT,
      "endedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("memberAId") REFERENCES members(id) ON DELETE CASCADE,
      FOREIGN KEY ("memberBId") REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "userId" INTEGER NOT NULL,
      "tokenHash" TEXT NOT NULL UNIQUE,
      "expiresAt" TEXT NOT NULL,
      "revokedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "userId" INTEGER NOT NULL,
      "tokenHash" TEXT NOT NULL UNIQUE,
      "expiresAt" TEXT NOT NULL,
      "usedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "authorId" INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT,
      summary TEXT,
      content TEXT NOT NULL,
      category TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT',
      visibility TEXT NOT NULL DEFAULT 'FAMILY',
      "thumbnailUrl" TEXT,
      "thumbnailPublicId" TEXT,
      "publishedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "deletedAt" TEXT,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE,
      FOREIGN KEY ("authorId") REFERENCES users(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "createdById" INTEGER NOT NULL,
      "relatedMemberId" INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      "eventType" TEXT NOT NULL DEFAULT 'OTHER',
      status TEXT NOT NULL DEFAULT 'UPCOMING',
      visibility TEXT NOT NULL DEFAULT 'FAMILY',
      "startAt" TEXT NOT NULL,
      "endAt" TEXT,
      location TEXT,
      "coverImageUrl" TEXT,
      "coverImagePublicId" TEXT,
      "isRecurring" INTEGER NOT NULL DEFAULT 0,
      "recurrenceRule" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "deletedAt" TEXT,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE,
      FOREIGN KEY ("createdById") REFERENCES users(id) ON DELETE RESTRICT,
      FOREIGN KEY ("relatedMemberId") REFERENCES members(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS honors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "memberId" INTEGER NOT NULL,
      "createdById" INTEGER NOT NULL,
      title TEXT NOT NULL,
      "honorType" TEXT NOT NULL DEFAULT 'OTHER',
      description TEXT,
      achievement TEXT,
      "imageUrl" TEXT,
      "imagePublicId" TEXT,
      "documentUrl" TEXT,
      "awardedAt" TEXT,
      "startAt" TEXT,
      "endAt" TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      "displayOrder" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "deletedAt" TEXT,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE,
      FOREIGN KEY ("memberId") REFERENCES members(id) ON DELETE CASCADE,
      FOREIGN KEY ("createdById") REFERENCES users(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS edit_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "targetMemberId" INTEGER NOT NULL,
      "requestType" TEXT NOT NULL DEFAULT 'edit_member',
      status TEXT NOT NULL DEFAULT 'PENDING',
      changes TEXT NOT NULL,
      reason TEXT NOT NULL,
      "submittedByName" TEXT NOT NULL,
      "submittedByPhone" TEXT,
      "reviewedBy" TEXT,
      "adminNote" TEXT,
      "reviewedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE,
      FOREIGN KEY ("targetMemberId") REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "familyId" INTEGER NOT NULL,
      "createdById" INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      "coverImage" TEXT,
      "coverImagePublicId" TEXT,
      visibility TEXT NOT NULL DEFAULT 'INTERNAL',
      status TEXT NOT NULL DEFAULT 'VISIBLE',
      "notifiedAt" TEXT,
      "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "deletedAt" TEXT,
      FOREIGN KEY ("familyId") REFERENCES families(id) ON DELETE CASCADE,
      FOREIGN KEY ("createdById") REFERENCES users(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS album_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "albumId" INTEGER NOT NULL,
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      "thumbnailUrl" TEXT,
      "cloudinaryPublicId" TEXT,
      "fileName" TEXT NOT NULL,
      description TEXT,
      "uploadedById" INTEGER NOT NULL,
      "uploadedAt" TEXT NOT NULL,
      "deletedAt" TEXT,
      FOREIGN KEY ("albumId") REFERENCES albums(id) ON DELETE CASCADE,
      FOREIGN KEY ("uploadedById") REFERENCES users(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);
    CREATE INDEX IF NOT EXISTS members_family_id_idx ON members ("familyId");
    CREATE INDEX IF NOT EXISTS parent_child_parent_id_idx ON parent_child_relations ("parentId");
    CREATE INDEX IF NOT EXISTS parent_child_child_id_idx ON parent_child_relations ("childId");
    CREATE INDEX IF NOT EXISTS marriages_member_a_id_idx ON marriages ("memberAId");
    CREATE INDEX IF NOT EXISTS marriages_member_b_id_idx ON marriages ("memberBId");
    CREATE INDEX IF NOT EXISTS posts_family_id_idx ON posts ("familyId");
    CREATE INDEX IF NOT EXISTS posts_author_id_idx ON posts ("authorId");
    CREATE INDEX IF NOT EXISTS events_family_id_idx ON events ("familyId");
    CREATE INDEX IF NOT EXISTS events_created_by_id_idx ON events ("createdById");
    CREATE INDEX IF NOT EXISTS honors_family_id_idx ON honors ("familyId");
    CREATE INDEX IF NOT EXISTS edit_requests_family_id_idx ON edit_requests ("familyId");
    CREATE INDEX IF NOT EXISTS albums_family_id_idx ON albums ("familyId");
    CREATE INDEX IF NOT EXISTS album_media_album_id_idx ON album_media ("albumId");
  `);
}

async function seedDatabase(db: SQLite.SQLiteDatabase) {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM users',
  );
  if ((row?.count ?? 0) > 0) return;

  const passwordHash = await hashLocalPassword('123456');
  const now = '2026-07-01T08:00:00.000Z';
  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const user of [
      [1, 'admin@test.com', 'Nguyễn Văn Trưởng'],
      [2, 'member@test.com', 'Nguyễn Thị B'],
      [3, 'cuong@test.com', 'Nguyễn Minh Cường'],
      [4, 'other@test.com', 'Trần Văn Quản'],
    ] as const) {
      await transaction.runAsync(
        'INSERT INTO users (id, email, "passwordHash", name, "createdAt", "updatedAt") VALUES (?, ?, ?, ?, ?, ?)',
        user[0],
        user[1],
        passwordHash,
        user[2],
        now,
        now,
      );
    }

    await transaction.runAsync(
      'INSERT INTO families (id, name, "originPlace", description, generations, "membersCount", "coverImageUrl", "createdAt", "updatedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      1,
      'Gia phả họ Nguyễn',
      'Thôn Đông, Hà Nội',
      NGUYEN_DESCRIPTION,
      3,
      11,
      'https://images.unsplash.com/photo-1528642474498-1af0c17fd8c3?auto=format&fit=crop&w=1200&q=80',
      now,
      now,
    );
    await transaction.runAsync(
      'INSERT INTO families (id, name, "originPlace", description, generations, "membersCount", "createdAt", "updatedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      2,
      'Gia phả họ Trần',
      'Nam Định',
      TRAN_DESCRIPTION,
      2,
      2,
      now,
      now,
    );

    const members = [
      [1, 1, 'Nguyễn Văn A', null, 'male', 1, 'Trưởng tộc', '1940-01-01', 1, 0, '2015-01-01', 'Hà Nội', 'Hà Nội', 'Nông nghiệp'],
      [2, 1, 'Lê Thị B', null, 'female', 1, null, '1945-01-01', 0, 1, null, 'Hà Nội', 'Hà Nội', null],
      [3, 1, 'Nguyễn Văn C', null, 'male', 2, 'Trưởng chi', '1968-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', 'Cán bộ hưu trí'],
      [4, 1, 'Trần Thị D', null, 'female', 2, null, '1970-01-01', 0, 1, null, 'Hà Nội', 'Hà Nội', null],
      [5, 1, 'Nguyễn Thị E', null, 'female', 2, null, '1972-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', null],
      [7, 1, 'Nguyễn Văn G', null, 'male', 3, null, '1995-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', 'Kỹ sư'],
      [8, 1, 'Nguyễn Thị H', null, 'female', 3, null, '1998-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', 'Giáo viên'],
      [9, 1, 'Hoàng Văn K', null, 'male', 3, null, '2000-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', null],
      [10, 1, 'Lê Văn Phụ', null, 'male', 2, null, '1969-01-01', 0, 1, null, 'Hà Nội', 'Hà Nội', null],
      [11, 1, 'Phạm Thị M', 'Vợ 2', 'female', 2, null, '1975-01-01', 0, 1, null, 'Hà Nội', 'Hà Nội', null],
      [12, 1, 'Nguyễn Văn N', null, 'male', 3, null, '2005-01-01', 0, 0, null, 'Hà Nội', 'Hà Nội', null],
      [20, 2, 'Trần Văn Nghĩa', null, 'male', 1, 'Trưởng họ', '1965-01-01', 0, 0, null, 'Nam Định', 'Nam Định', 'Thợ mộc'],
      [21, 2, 'Trần Thị Hoa', null, 'female', 2, null, '1994-01-01', 0, 0, null, 'Nam Định', 'Nam Định', null],
    ] as const;
    for (const member of members) {
      await transaction.runAsync(
        `INSERT INTO members (
          id, "familyId", "fullName", "otherName", gender, generation, role,
          "dateOfBirth", "isDeceased", "isInLaw", "dateOfDeath", "placeOfBirth",
          "currentAddress", occupation, "createdAt", "updatedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ...member,
        now,
        now,
      );
    }

    for (const marriage of [
      [1, 1, 2],
      [2, 3, 4],
      [3, 5, 10],
      [4, 3, 11],
    ]) {
      await transaction.runAsync(
        'INSERT INTO marriages (id, "memberAId", "memberBId", status, "createdAt", "updatedAt") VALUES (?, ?, ?, ?, ?, ?)',
        marriage[0], marriage[1], marriage[2], 'ACTIVE', now, now,
      );
    }
    for (const relation of [
      [1, 1, 3], [2, 1, 5], [3, 3, 7], [4, 4, 7], [5, 3, 8],
      [6, 4, 8], [7, 5, 9], [8, 3, 12], [9, 11, 12],
    ]) {
      await transaction.runAsync(
        'INSERT INTO parent_child_relations (id, "parentId", "childId", "relationType", "createdAt") VALUES (?, ?, ?, ?, ?)',
        relation[0], relation[1], relation[2], 'biological_child', now,
      );
    }

    const events = [
      [1, 'Ngày giỗ cụ Tổ Nguyễn Văn Khai', 'Con cháu tập trung dâng hương, đọc gia phả và dùng bữa cơm họ.', 'DEATH_ANNIVERSARY', 'UPCOMING', 'PUBLIC', '2026-08-22T08:00:00.000Z', '2026-08-22T11:30:00.000Z', 'Từ đường họ Nguyễn, thôn Đông', 1],
      [2, 'Họp họ quý III', 'Bàn kế hoạch tu sửa nhà thờ họ.', 'FAMILY_MEETING', 'UPCOMING', 'FAMILY', '2026-09-27T19:00:00.000Z', '2026-09-27T21:00:00.000Z', 'Nhà văn hóa thôn', 1],
      [3, 'Trao học bổng khuyến học', 'Trao phần thưởng cho con cháu đạt thành tích cao.', 'SCHOLARSHIP', 'UPCOMING', 'PUBLIC', '2026-10-16T15:00:00.000Z', '2026-10-16T17:00:00.000Z', 'Sân từ đường', 0],
    ] as const;
    for (const event of events) {
      await transaction.runAsync(
        `INSERT INTO events (
          id, "familyId", "createdById", title, description, "eventType", status,
          visibility, "startAt", "endAt", location, "isRecurring", "recurrenceRule",
          "createdAt", "updatedAt"
        ) VALUES (?, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        event[0], event[1], event[2], event[3], event[4], event[5], event[6],
        event[7], event[8], event[9],
        JSON.stringify({
          inputCalendar: 'SOLAR',
          recurrence: { frequency: event[9] ? 'YEARLY' : 'NONE', interval: 1 },
          reminders: [],
          sendNotification: Boolean(event[9]),
        }),
        now,
        now,
      );
    }

    const posts = [
      [1, 'Lễ dâng hương đầu xuân tại từ đường họ Nguyễn', 'Con cháu các chi họ cùng về từ đường dâng hương.', 'Hoạt động dòng họ', 'PUBLISHED', 'PUBLIC'],
      [2, 'Danh sách học sinh nhận thưởng khuyến học năm 2026', 'Quỹ khuyến học công bố danh sách con cháu nổi bật.', 'Khuyến học', 'PUBLISHED', 'FAMILY'],
      [3, 'Ghi chép về cụ Nguyễn Văn Thành trong gia phả cũ', 'Một số tư liệu mới tìm được từ bản gia phả chép tay.', 'Lịch sử và truyền thống', 'DRAFT', 'FAMILY'],
    ] as const;
    for (const post of posts) {
      await transaction.runAsync(
        `INSERT INTO posts (
          id, "familyId", "authorId", title, slug, summary, content, category,
          status, visibility, "publishedAt", "createdAt", "updatedAt"
        ) VALUES (?, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        post[0], post[1], `bai-viet-${post[0]}`, post[2],
        JSON.stringify([{ id: `seed-post-${post[0]}`, type: 'PARAGRAPH', text: post[2] }]),
        post[3], post[4], post[5], post[4] === 'PUBLISHED' ? now : null, now, now,
      );
    }

    await transaction.runAsync(
      `INSERT INTO edit_requests (
        id, "familyId", "targetMemberId", "requestType", status, changes, reason,
        "submittedByName", "submittedByPhone", "createdAt", "updatedAt"
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      1, 1, 8, 'edit_member', 'PENDING',
      JSON.stringify({ occupation: { old: 'Giáo viên', new: 'Giáo viên trung học' } }),
      'Cập nhật nghề nghiệp mới cho thành viên.', 'Nguyễn Thị H', '0900000001', now, now,
    );

    for (const album of [
      [1, 'Lễ Thanh Minh 2026', 'Những khoảnh khắc con cháu về tảo mộ.', 'PUBLIC'],
      [2, 'Khánh thành từ đường', 'Album nội bộ ghi lại lễ khánh thành.', 'INTERNAL'],
    ] as const) {
      await transaction.runAsync(
        `INSERT INTO albums (
          id, "familyId", "createdById", title, description, visibility, status,
          "createdAt", "updatedAt"
        ) VALUES (?, 1, 1, ?, ?, ?, 'VISIBLE', ?, ?)`,
        album[0], album[1], album[2], album[3], now, now,
      );
    }
    for (const media of [
      [1, 1, 'IMAGE', 'https://images.unsplash.com/photo-1528642474498-1af0c17fd8c3?auto=format&fit=crop&w=1200&q=80', 'dang-huong.webp', 'Con cháu chuẩn bị lễ vật.'],
      [2, 1, 'IMAGE', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80', 'gap-mat.webp', 'Các gia đình chụp ảnh lưu niệm.'],
      [3, 2, 'IMAGE', 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80', 'tu-duong.webp', 'Cổng từ đường sau khi hoàn thiện.'],
    ] as const) {
      await transaction.runAsync(
        `INSERT INTO album_media (
          id, "albumId", type, url, "thumbnailUrl", "fileName", description,
          "uploadedById", "uploadedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        media[0], media[1], media[2], media[3], media[3], media[4], media[5], now,
      );
    }
  });
}

async function migrateDatabase(
  db: SQLite.SQLiteDatabase,
  currentVersion: number,
) {
  if (currentVersion < 2) {
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(
        'UPDATE families SET description = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE description = ?',
        NGUYEN_DESCRIPTION,
        LEGACY_NGUYEN_DESCRIPTION,
      );
      await transaction.runAsync(
        'UPDATE families SET description = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE description = ?',
        TRAN_DESCRIPTION,
        LEGACY_TRAN_DESCRIPTION,
      );
    });
  }

  if (currentVersion < 3) {
    const storageColumns = [
      ['families', 'coverImagePublicId'],
      ['members', 'avatarPublicId'],
      ['posts', 'thumbnailPublicId'],
      ['events', 'coverImagePublicId'],
      ['honors', 'imagePublicId'],
      ['albums', 'coverImagePublicId'],
      ['album_media', 'cloudinaryPublicId'],
    ] as const;
    for (const [table, column] of storageColumns) {
      const columns = await db.getAllAsync<{ name: string }>(
        `PRAGMA table_info(${table})`,
      );
      if (!columns.some((item) => item.name === column)) {
        await db.execAsync(
          `ALTER TABLE ${table} ADD COLUMN "${column}" TEXT`,
        );
      }
    }
  }

  if (currentVersion < DATABASE_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  }
}

export async function getLocalDatabase() {
  databasePromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await createSchema(db);
    const version = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version',
    );
    await seedDatabase(db);
    await migrateDatabase(db, version?.user_version ?? 0);
    return db;
  })();
  return databasePromise;
}

export const LOCAL_DATABASE_NAME = DATABASE_NAME;
