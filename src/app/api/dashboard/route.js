import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import {
  StudentProfile,
  RecordedLecture,
  LectureProgress,
  QuizAttempt,
  PaperAnalysis,
  WeaknessReport,
} from '@/models/models';

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await connectDB();
    const userId = auth.user.id;

    const [
      profile,
      lectureProgress,
      totalPublishedLectures,
      quizAttempts,
      paperAnalyses,
      weakTopics,
    ] = await Promise.all([
      StudentProfile.findOne({ userId }).lean(),
      LectureProgress.find({ userId })
        .populate('lectureId', 'title duration topic')
        .sort({ lastWatchedAt: -1 })
        .lean(),
      RecordedLecture.countDocuments({ isPublished: true }),
      QuizAttempt.find({ userId }).sort({ createdAt: -1 }).lean(),
      PaperAnalysis.find({ userId }).sort({ createdAt: -1 }).lean(),
      WeaknessReport.find({ userId }).sort({ accuracy: 1 }).lean(),
    ]);

    const lecturesWatched = lectureProgress.filter(
      (lp) => lp.completed || lp.progressPercent > 0
    ).length;

    const completedQuizzes = quizAttempts.length;
    const avgQuizScore =
      completedQuizzes > 0
        ? Math.round(
            quizAttempts.reduce((sum, q) => sum + (q.percentage || 0), 0) /
              completedQuizzes
          )
        : 0;

    const lectureRatio =
      totalPublishedLectures > 0
        ? Math.round((lecturesWatched / totalPublishedLectures) * 100)
        : 0;
    const overallProgress =
      completedQuizzes > 0 || lecturesWatched > 0
        ? Math.round((lectureRatio + avgQuizScore) / 2)
        : 0;

    return NextResponse.json({
      user: auth.user,
      profile: profile || null,
      stats: {
        lecturesWatched,
        totalPublishedLectures,
        completedQuizzes,
        avgQuizScore,
        pastPapersAnalyzed: paperAnalyses.length,
        weakTopicsCount: weakTopics.filter((w) => w.accuracy < 70).length,
        overallProgress,
      },
      recentQuizzes: quizAttempts.slice(0, 4),
      recentLectures: lectureProgress.slice(0, 4),
      recentAnalyses: paperAnalyses.slice(0, 3),
      weakTopics: weakTopics.slice(0, 4),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load dashboard' },
      { status: 500 }
    );
  }
}