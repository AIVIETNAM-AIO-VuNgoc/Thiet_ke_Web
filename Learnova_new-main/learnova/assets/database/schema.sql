-- =====================================================================
--  LEARNOVA – CẤU TRÚC CƠ SỞ DỮ LIỆU (SQLite 3.35+, dễ chuyển sang MySQL / PostgreSQL)
--  Nạp:   sqlite3 learnova.db < database/schema.sql
--         sqlite3 learnova.db < database/seed.sql        (dữ liệu mẫu, xem export-seed.mjs)
--
--  Quy ước: khóa chính văn bản (id) giữ nguyên mã đang dùng trên giao diện
--  (1A, HS2026001, a01, q001 ...). Ngày giờ lưu dạng 'YYYY-MM-DD HH:MM:SS'.
--  Điểm thang 10. Mọi ràng buộc quan trọng nằm trong CHECK / FOREIGN KEY.
-- =====================================================================
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- 1. TRƯỜNG, TÀI KHOẢN, GÓI DỊCH VỤ, THANH TOÁN
-- ---------------------------------------------------------------------
CREATE TABLE schools (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE
);

CREATE TABLE users (
  id              INTEGER PRIMARY KEY,
  role            TEXT NOT NULL DEFAULT 'teacher' CHECK (role IN ('teacher', 'admin')),
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  username        TEXT UNIQUE COLLATE NOCASE,
  full_name       TEXT NOT NULL,
  phone           TEXT,
  avatar_url      TEXT,                               -- ảnh JPG/PNG ≤ 5MB (đường dẫn hoặc data URL)
  password_hash   TEXT NOT NULL,                      -- PBKDF2-SHA-256, hex
  password_salt   TEXT NOT NULL,
  hash_iterations INTEGER NOT NULL DEFAULT 120000 CHECK (hash_iterations >= 100000),
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked', 'deleted')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at      TEXT
);

CREATE TABLE plans (
  id           TEXT PRIMARY KEY,                      -- free | pro
  name         TEXT NOT NULL,
  tagline      TEXT,
  badge        TEXT,
  price_month  INTEGER NOT NULL DEFAULT 0 CHECK (price_month >= 0),
  price_year   INTEGER NOT NULL DEFAULT 0 CHECK (price_year >= 0),
  max_classes  INTEGER NOT NULL CHECK (max_classes > 0),
  max_students INTEGER NOT NULL CHECK (max_students > 0)
);

CREATE TABLE plan_features (
  plan_id   TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  label     TEXT NOT NULL,
  included  INTEGER NOT NULL DEFAULT 1 CHECK (included IN (0, 1)),
  PRIMARY KEY (plan_id, position)
);

CREATE TABLE teacher_profiles (
  user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  school_id    INTEGER REFERENCES schools(id) ON DELETE SET NULL,
  job_title    TEXT,
  birth_date   TEXT,
  address      TEXT,
  plan_id      TEXT NOT NULL DEFAULT 'free' REFERENCES plans(id),
  plan_renewal TEXT
);

CREATE TABLE transactions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id     TEXT NOT NULL REFERENCES plans(id),
  description TEXT NOT NULL,
  amount      INTEGER NOT NULL CHECK (amount >= 0),
  status      TEXT NOT NULL,
  paid_at     TEXT NOT NULL
);

CREATE TABLE devices (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  place          TEXT,
  last_active_at TEXT,
  is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- Cài đặt (trang #/settings): thông báo, cỡ chữ, tiêu chí "học sinh cần quan tâm", bộ lọc mặc định
CREATE TABLE user_settings (
  user_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  font_size           TEXT NOT NULL DEFAULT 'md' CHECK (font_size IN ('sm', 'md', 'lg')),
  attention_avg_below REAL NOT NULL DEFAULT 5 CHECK (attention_avg_below BETWEEN 0 AND 10),
  attention_overdue   INTEGER NOT NULL DEFAULT 2 CHECK (attention_overdue >= 0),
  default_subject_id  TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  default_range       TEXT NOT NULL DEFAULT 'all' CHECK (default_range IN ('7', '30', 'term', 'all')),
  default_sort        TEXT NOT NULL DEFAULT 'name',
  notify_submitted    INTEGER NOT NULL DEFAULT 1 CHECK (notify_submitted IN (0, 1)),
  notify_due_soon     INTEGER NOT NULL DEFAULT 1 CHECK (notify_due_soon IN (0, 1)),
  notify_overdue      INTEGER NOT NULL DEFAULT 1 CHECK (notify_overdue IN (0, 1)),
  notify_attention    INTEGER NOT NULL DEFAULT 1 CHECK (notify_attention IN (0, 1)),
  notify_product      INTEGER NOT NULL DEFAULT 0 CHECK (notify_product IN (0, 1)),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 2. MÔN HỌC, LỚP, HỌC SINH, PHỤ HUYNH
-- ---------------------------------------------------------------------
CREATE TABLE subjects (
  id   TEXT PRIMARY KEY,                              -- toan | van | anh
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE classes (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  grade       INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 5),
  school_year TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'Đang hoạt động'
              CHECK (status IN ('Đang hoạt động', 'Đã kết thúc', 'Lưu trữ')),
  color       TEXT NOT NULL DEFAULT 'green' CHECK (color IN ('green', 'blue', 'amber', 'rose')),
  teacher_id  INTEGER NOT NULL REFERENCES users(id)
);

CREATE TABLE class_subjects (
  class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id),
  PRIMARY KEY (class_id, subject_id)
);

CREATE TABLE students (
  id        TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  gender    TEXT NOT NULL CHECK (gender IN ('Nam', 'Nữ')),
  dob       TEXT,
  class_id  TEXT NOT NULL REFERENCES classes(id),
  status    TEXT NOT NULL DEFAULT 'Hoạt động' CHECK (status IN ('Hoạt động', 'Tạm khóa')),
  joined_at TEXT
);

CREATE TABLE guardians (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  TEXT NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  relation    TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  link_status TEXT NOT NULL DEFAULT 'pending' CHECK (link_status IN ('linked', 'pending', 'none'))
);

-- Lịch sử mời / xác nhận liên kết phụ huynh (DS04)
CREATE TABLE parent_invites (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  guardian_id INTEGER NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
  sent_at     TEXT NOT NULL DEFAULT (datetime('now')),
  channel     TEXT NOT NULL DEFAULT 'Bản minh họa',
  status      TEXT NOT NULL DEFAULT 'Đã ghi nhận'
);

-- Nhận xét của giáo viên về học sinh, có lịch sử các lần sửa (DS05, PT06)
CREATE TABLE student_comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  content    TEXT NOT NULL CHECK (length(trim(content)) > 0 AND length(content) <= 2000),
  approved   INTEGER NOT NULL DEFAULT 1 CHECK (approved IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 3. NGÂN HÀNG CÂU HỎI
--    kind: mc = trắc nghiệm, tf = đúng/sai, fill = điền đáp án ngắn, essay = tự luận
--    mc: đáp án nằm ở question_options.is_correct; các dạng khác: answer_key
--    (essay: answer_key là tiêu chí chấm).
-- ---------------------------------------------------------------------
CREATE TABLE questions (
  id         TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id),
  grade      INTEGER CHECK (grade BETWEEN 1 AND 5),
  topic      TEXT,
  level      TEXT NOT NULL DEFAULT 'Thông hiểu' CHECK (level IN ('Nhận biết', 'Thông hiểu', 'Vận dụng')),
  kind       TEXT NOT NULL CHECK (kind IN ('mc', 'tf', 'fill', 'essay')),
  content    TEXT NOT NULL,
  answer_key TEXT,
  explanation TEXT,
  image_url  TEXT,
  source     TEXT NOT NULL DEFAULT 'bank' CHECK (source IN ('bank', 'assignment')),
  owner      TEXT NOT NULL DEFAULT 'Thư viện chung',  -- 'Thư viện chung' | 'Của tôi'
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT,                                    -- xóa mềm khi câu đã nằm trong bài giao
  CHECK (kind = 'mc' OR kind = 'essay' OR answer_key IS NOT NULL)
);

CREATE TABLE question_options (
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  content     TEXT NOT NULL,
  is_correct  INTEGER NOT NULL DEFAULT 0 CHECK (is_correct IN (0, 1)),
  PRIMARY KEY (question_id, position)
);

CREATE TABLE topics (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id TEXT NOT NULL REFERENCES subjects(id),
  grade      INTEGER CHECK (grade BETWEEN 1 AND 5),
  name       TEXT NOT NULL,
  UNIQUE (subject_id, grade, name)
);

CREATE TABLE tags (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#2d6a4a'
);

CREATE TABLE question_tags (
  question_id TEXT    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  tag_id      INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

CREATE TABLE favorite_questions (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, question_id)
);

-- ---------------------------------------------------------------------
-- 4. BÀI GIAO (bài tập / bài kiểm tra)
--    grading_mode: auto = máy chấm hết; manual = có câu tự luận, giáo viên chấm
-- ---------------------------------------------------------------------
CREATE TABLE assignments (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  subject_id   TEXT NOT NULL REFERENCES subjects(id),
  kind         TEXT NOT NULL CHECK (kind IN ('Bài tập', 'Bài kiểm tra')),
  grading_mode TEXT NOT NULL DEFAULT 'auto' CHECK (grading_mode IN ('auto', 'manual')),
  status       TEXT NOT NULL DEFAULT 'Đã giao' CHECK (status IN ('Bản nháp', 'Đã giao')),
  grade        INTEGER CHECK (grade BETWEEN 1 AND 5),
  description  TEXT,
  duration_min INTEGER CHECK (duration_min IS NULL OR duration_min > 0),
  allow_retry  INTEGER NOT NULL DEFAULT 0 CHECK (allow_retry IN (0, 1)),
  show_answer  INTEGER NOT NULL DEFAULT 0 CHECK (show_answer IN (0, 1)),
  start_at     TEXT,
  due_date     TEXT,
  max_score    REAL NOT NULL DEFAULT 10 CHECK (max_score > 0),
  created_by   INTEGER NOT NULL REFERENCES users(id),
  created_at   TEXT NOT NULL,
  archived_at  TEXT,
  deleted_at   TEXT
);

CREATE TABLE assignment_classes (
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  class_id      TEXT NOT NULL REFERENCES classes(id),
  PRIMARY KEY (assignment_id, class_id)
);

CREATE TABLE assignment_students (               -- giao cho học sinh cụ thể (không theo lớp)
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id    TEXT NOT NULL REFERENCES students(id),
  PRIMARY KEY (assignment_id, student_id)
);

CREATE TABLE assignment_questions (
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  question_id   TEXT NOT NULL REFERENCES questions(id),
  position      INTEGER NOT NULL CHECK (position > 0),
  points        REAL NOT NULL CHECK (points > 0),
  PRIMARY KEY (assignment_id, question_id),
  UNIQUE (assignment_id, position)
);

-- ---------------------------------------------------------------------
-- 5. LƯỢT LÀM BÀI VÀ CHẤM BÀI
--    status: Chưa nộp -> Đã nộp (chờ chấm) -> Đã chấm
--    score  chỉ có khi 'Đã chấm' và bằng tổng submission_answers.score
-- ---------------------------------------------------------------------
CREATE TABLE submissions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id   TEXT    NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id      TEXT    NOT NULL REFERENCES students(id),
  attempt_no      INTEGER NOT NULL DEFAULT 1 CHECK (attempt_no >= 1),
  status          TEXT    NOT NULL DEFAULT 'Chưa nộp' CHECK (status IN ('Chưa nộp', 'Đã nộp', 'Đã chấm')),
  submitted_at    TEXT,
  graded_at       TEXT,
  graded_by       INTEGER REFERENCES users(id),
  score           REAL CHECK (score IS NULL OR score BETWEEN 0 AND 10),
  teacher_comment TEXT,
  UNIQUE (assignment_id, student_id, attempt_no),
  CHECK (status = 'Chưa nộp' OR submitted_at IS NOT NULL),
  CHECK ((status = 'Đã chấm') = (score IS NOT NULL))
);

CREATE TABLE submission_answers (
  submission_id   INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  question_id     TEXT    NOT NULL REFERENCES questions(id),
  selected_option INTEGER,                              -- trắc nghiệm: vị trí phương án đã chọn
  answer_text     TEXT,                                 -- đúng/sai, điền đáp án, tự luận
  is_correct      INTEGER CHECK (is_correct IN (0, 1)), -- NULL = chưa kết luận (tự luận chờ chấm)
  score           REAL CHECK (score IS NULL OR score >= 0),  -- NULL = chưa chấm
  teacher_note    TEXT,
  PRIMARY KEY (submission_id, question_id)
);

-- ---------------------------------------------------------------------
-- 6. BÁO CÁO PHỤ HUYNH, THÔNG BÁO, NHẬT KÝ
-- ---------------------------------------------------------------------
CREATE TABLE report_logs (
  id            INTEGER PRIMARY KEY,
  teacher_id    INTEGER NOT NULL REFERENCES users(id),
  sent_at       TEXT NOT NULL,
  scope         TEXT NOT NULL,
  sent_count    INTEGER NOT NULL DEFAULT 0 CHECK (sent_count >= 0),
  skipped_count INTEGER NOT NULL DEFAULT 0 CHECK (skipped_count >= 0),
  status        TEXT NOT NULL DEFAULT 'Đã ghi nhận (bản minh họa)'
);

CREATE TABLE report_log_items (
  log_id INTEGER NOT NULL REFERENCES report_logs(id) ON DELETE CASCADE,
  kind   TEXT NOT NULL CHECK (kind IN ('content', 'channel')),
  value  TEXT NOT NULL,
  PRIMARY KEY (log_id, kind, value)
);

CREATE TABLE notifications (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('submitted', 'dueSoon', 'overdue', 'attention', 'product')),
  message       TEXT NOT NULL,
  route         TEXT,
  assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
  student_id    TEXT REFERENCES students(id) ON DELETE CASCADE,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  read_at       TEXT
);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,                              -- vd: grade_submission, delete_class
  entity     TEXT NOT NULL,
  entity_id  TEXT,
  detail     TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 7. CHỈ MỤC
-- ---------------------------------------------------------------------
CREATE INDEX idx_students_class        ON students(class_id);
CREATE INDEX idx_questions_filter      ON questions(subject_id, grade, kind) WHERE deleted_at IS NULL;
CREATE INDEX idx_assignments_subject   ON assignments(subject_id, due_date);
CREATE INDEX idx_assign_classes_class  ON assignment_classes(class_id);
CREATE INDEX idx_submissions_assign    ON submissions(assignment_id, status);
CREATE INDEX idx_submissions_student   ON submissions(student_id);
CREATE INDEX idx_answers_question      ON submission_answers(question_id);
CREATE INDEX idx_notifications_unread  ON notifications(user_id, read_at);
CREATE INDEX idx_comments_student      ON student_comments(student_id, created_at);

-- ---------------------------------------------------------------------
-- 8. VIEW BÁO CÁO (trang Chi tiết kết quả, Phân tích học tập, Tổng quan)
-- ---------------------------------------------------------------------
-- Thống kê từng bài: đã nộp, chờ chấm, đã chấm, điểm trung bình
CREATE VIEW v_assignment_stats AS
SELECT a.id                                          AS assignment_id,
       a.title, a.subject_id, a.kind, a.grading_mode, a.due_date,
       COUNT(s.id)                                   AS expected,
       SUM(s.status <> 'Chưa nộp')                   AS submitted,
       SUM(s.status = 'Đã nộp')                      AS pending_grading,
       SUM(s.status = 'Đã chấm')                     AS graded,
       ROUND(AVG(s.score), 2)                        AS avg_score
FROM assignments a
LEFT JOIN submissions s ON s.assignment_id = a.id
WHERE a.deleted_at IS NULL
GROUP BY a.id;

-- Điểm từng câu lệch tổng (phải rỗng): dùng để kiểm tra dữ liệu chấm
CREATE VIEW v_score_mismatch AS
SELECT s.id AS submission_id, s.score AS total_score, ROUND(SUM(x.score), 2) AS sum_answers
FROM submissions s JOIN submission_answers x ON x.submission_id = s.id
WHERE s.status = 'Đã chấm'
GROUP BY s.id
HAVING ABS(s.score - SUM(x.score)) > 0.001;

-- Điểm trung bình từng học sinh theo môn
CREATE VIEW v_student_subject_avg AS
SELECT st.id AS student_id, st.full_name, st.class_id, a.subject_id,
       COUNT(s.id) AS graded_count, ROUND(AVG(s.score), 2) AS avg_score
FROM students st
JOIN submissions s ON s.student_id = st.id AND s.status = 'Đã chấm'
JOIN assignments a ON a.id = s.assignment_id
GROUP BY st.id, a.subject_id;

-- Tỷ lệ đúng / sai theo chủ đề (chỉ câu máy chấm được)
CREATE VIEW v_topic_accuracy AS
SELECT q.subject_id, q.grade, q.topic, q.kind,
       COUNT(*)                                       AS attempts,
       SUM(x.is_correct)                              AS correct,
       ROUND(100.0 * SUM(x.is_correct) / COUNT(*), 1) AS correct_pct
FROM submission_answers x JOIN questions q ON q.id = x.question_id
WHERE x.is_correct IS NOT NULL
GROUP BY q.subject_id, q.grade, q.topic, q.kind;

-- Hàng chờ chấm của giáo viên: bài nào còn bao nhiêu lượt nộp chưa chấm
CREATE VIEW v_grading_queue AS
SELECT s.id AS submission_id, a.id AS assignment_id, a.title, a.subject_id,
       st.id AS student_id, st.full_name, st.class_id, s.submitted_at,
       (SELECT COUNT(*) FROM submission_answers x
         WHERE x.submission_id = s.id AND x.score IS NULL) AS ungraded_answers
FROM submissions s
JOIN assignments a ON a.id = s.assignment_id
JOIN students st   ON st.id = s.student_id
WHERE s.status = 'Đã nộp'
ORDER BY s.submitted_at;
