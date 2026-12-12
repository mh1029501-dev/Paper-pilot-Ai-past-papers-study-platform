import mongoose from 'mongoose';

const { Schema } = mongoose;

// 1. Users (Auth + Role: STUDENT | ADMIN)
const UserSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['STUDENT', 'ADMIN'], default: 'STUDENT' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 2. Student Profile
const StudentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    avatarUrl: { type: String, default: '' },
    educationLevel: { type: String, default: 'Matric (SSC)' },
    className: { type: String, default: 'Class 9' },
    boardName: { type: String, default: 'FBISE' },
    subjects: [{ type: String }],
    institution: { type: String, default: '' },
  },
  { timestamps: true }
);

// 3. Educational Boards
const EducationBoardSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    shortName: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 4. Classes (Class 9, Class 10, expandable)
const ClassLevelSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    subtitle: { type: String, default: '' },
    order: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 5. Subjects
const SubjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    classId: { type: Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'EducationBoard', default: null },
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 6. Chapters
const ChapterSchema = new Schema(
  {
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    topics: [{ type: String }],
    inShortSyllabus: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 7. Recorded Lectures (YouTube Embeds & Playlists)
const RecordedLectureSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    youtubeUrl: { type: String, default: '' },
    playlistUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    duration: { type: String, default: '25:00' },
    instructor: { type: String, default: 'PaperPilot Faculty' },
    classId: { type: Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true },
    topic: { type: String, default: '' },
    notes: { type: String, default: '' },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// 8. Lecture Progress
const LectureProgressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lectureId: { type: Schema.Types.ObjectId, ref: 'RecordedLecture', required: true },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    completed: { type: Boolean, default: false },
    lastWatchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
LectureProgressSchema.index({ userId: 1, lectureId: 1 }, { unique: true });

// 9. Past Papers (Historical Year Management: never deletes old years)
const PastPaperSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    classId: { type: Schema.Types.ObjectId, ref: 'ClassLevel', required: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'EducationBoard', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    examYear: { type: Number, required: true, index: true },
    examType: { type: String, enum: ['Annual', 'Supplementary'], default: 'Annual' },
    session: { type: String, default: 'Annual' },
    totalMarks: { type: Number, default: 65 },
    fileUrl: { type: String, required: true },
    fileType: { type: String, enum: ['pdf', 'image'], default: 'pdf' },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// 10. Student Past Paper AI Analysis History
const PaperAnalysisSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    fileUrl: { type: String, default: '' },
    fileType: { type: String, enum: ['pdf', 'image'], default: 'pdf' },
    subject: { type: String, default: 'General' },
    className: { type: String, default: 'Class 9' },
    summary: { type: String, default: '' },
    repeatedQuestions: [{ question: String, frequency: String, marks: String }],
    importantTopics: [{ topic: String, weightagePercent: Number, reason: String }],
    recommendations: [{ type: String }],
  },
  { timestamps: true }
);

// 11. AI Chat History
const AiChatMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: { type: String, required: true, index: true },
    sessionTitle: { type: String, default: 'Study Session' },
    className: { type: String, default: 'Class 9' },
    subject: { type: String, default: 'Physics' },
    chapter: { type: String, default: '' },
    topic: { type: String, default: '' },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

// 12. Quizzes & Quiz Attempts
const QuizQuestionSubSchema = new Schema(
  {
    question: { type: String, required: true },
    options: [{ type: String }],
    correctIndex: { type: Number, required: true },
    explanation: { type: String, default: '' },
    topic: { type: String, default: '' },
    userSelectedIndex: { type: Number, default: null },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const QuizAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    className: { type: String, required: true },
    board: { type: String, default: 'FBISE' },
    subject: { type: String, required: true },
    chapter: { type: String, default: 'All Chapters' },
    topic: { type: String, default: '' },
    difficulty: { type: String, default: 'Medium' },
    questionType: { type: String, default: 'MCQs' },
    questions: [QuizQuestionSubSchema],
    totalQuestions: { type: Number, required: true },
    correctCount: { type: Number, required: true },
    score: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    percentage: { type: Number, required: true },
    timeTakenSeconds: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// 13. Weakness Reports
const WeaknessReportSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    className: { type: String, default: 'Class 9' },
    subject: { type: String, required: true },
    chapter: { type: String, default: '' },
    topic: { type: String, required: true },
    accuracy: { type: Number, required: true },
    attemptsCount: { type: Number, default: 1 },
    pattern: { type: String, default: 'Needs Revision' },
    recommendation: { type: String, default: '' },
  },
  { timestamps: true }
);

// 14. Uploaded Files Registry
const UploadedFileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, default: 0 },
    category: {
      type: String,
      enum: ['past-paper', 'analysis', 'avatar', 'thumbnail'],
      default: 'past-paper',
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export const StudentProfile =
  mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema);
export const EducationBoard =
  mongoose.models.EducationBoard || mongoose.model('EducationBoard', EducationBoardSchema);
export const ClassLevel =
  mongoose.models.ClassLevel || mongoose.model('ClassLevel', ClassLevelSchema);
export const Subject =
  mongoose.models.Subject || mongoose.model('Subject', SubjectSchema);
export const Chapter =
  mongoose.models.Chapter || mongoose.model('Chapter', ChapterSchema);
export const RecordedLecture =
  mongoose.models.RecordedLecture || mongoose.model('RecordedLecture', RecordedLectureSchema);
export const LectureProgress =
  mongoose.models.LectureProgress || mongoose.model('LectureProgress', LectureProgressSchema);
export const PastPaper =
  mongoose.models.PastPaper || mongoose.model('PastPaper', PastPaperSchema);
export const PaperAnalysis =
  mongoose.models.PaperAnalysis || mongoose.model('PaperAnalysis', PaperAnalysisSchema);
export const AiChatMessage =
  mongoose.models.AiChatMessage || mongoose.model('AiChatMessage', AiChatMessageSchema);
export const QuizAttempt =
  mongoose.models.QuizAttempt || mongoose.model('QuizAttempt', QuizAttemptSchema);
export const WeaknessReport =
  mongoose.models.WeaknessReport || mongoose.model('WeaknessReport', WeaknessReportSchema);
export const UploadedFile =
  mongoose.models.UploadedFile || mongoose.model('UploadedFile', UploadedFileSchema);