import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/db';
import { hashPassword } from '../../../lib/auth';
import {
  User,
  EducationBoard,
  ClassLevel,
  Subject,
  Chapter,
  RecordedLecture,
  PastPaper,
} from '../../../models/models';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!body.secret || body.secret !== process.env.JWT_SECRET) {
      return NextResponse.json(
        { error: 'Forbidden: Invalid setup secret' },
        { status: 403 }
      );
    }

    await connectDB();

    // 1. Create initial Admin account ONLY if none exists
    let adminUser = await User.findOne({ role: 'ADMIN' });
    if (!adminUser) {
      const adminPasswordHash = await hashPassword('Admin@12345');
      adminUser = await User.create({
        fullName: 'PaperPilot Administrator',
        email: 'admin@paperpilot.ai',
        passwordHash: adminPasswordHash,
        role: 'ADMIN',
        isActive: true,
      });
    }

    // 2. Seed Boards
    const boardsSpec = [
      { name: 'Federal Board (FBISE)', shortName: 'FBISE' },
      { name: 'BISE Lahore', shortName: 'BISE Lahore' },
      { name: 'Karachi Board (BSEK/BIEK)', shortName: 'Karachi Board' },
      { name: 'BISE Rawalpindi', shortName: 'BISE Rawalpindi' },
    ];
    const boards = {};
    for (const b of boardsSpec) {
      let existing = await EducationBoard.findOne({ name: b.name });
      if (!existing) existing = await EducationBoard.create(b);
      boards[b.shortName] = existing;
    }

    // 3. Seed Classes 9 & 10 (expandable later via Admin Panel)
    const classesSpec = [
      { name: 'Class 9', subtitle: 'SSC Part I • Matriculation', order: 1 },
      { name: 'Class 10', subtitle: 'SSC Part II • Matriculation', order: 2 },
    ];
    const classes = {};
    for (const c of classesSpec) {
      let existing = await ClassLevel.findOne({ name: c.name });
      if (!existing) existing = await ClassLevel.create(c);
      classes[c.name] = existing;
    }

    // 4. Seed Initial Subjects & Chapters if empty
    const subjectCount = await Subject.countDocuments();
    if (subjectCount === 0) {
      const phy9 = await Subject.create({
        name: 'Physics',
        classId: classes['Class 9']._id,
        boardId: boards['FBISE']._id,
        description: 'Physical quantities, kinematics, dynamics, and gravitation.',
      });
      const math9 = await Subject.create({
        name: 'Mathematics',
        classId: classes['Class 9']._id,
        boardId: boards['FBISE']._id,
        description: 'Matrices, logarithms, algebraic expressions, and theorems.',
      });
      const cs10 = await Subject.create({
        name: 'Computer Science',
        classId: classes['Class 10']._id,
        boardId: boards['FBISE']._id,
        description: 'C programming basics, conditional logic, loops, and functions.',
      });

      const chPhy2 = await Chapter.create({
        number: 2,
        title: 'Kinematics',
        subjectId: phy9._id,
        topics: ['Scalars & Vectors', 'Speed-Time Graphs', 'Equations of Motion'],
      });
      const chPhy3 = await Chapter.create({
        number: 3,
        title: 'Dynamics',
        subjectId: phy9._id,
        topics: ['Newton Laws of Motion', 'Momentum', 'Pulley Tension'],
      });
      const chMath1 = await Chapter.create({
        number: 1,
        title: 'Matrices and Determinants',
        subjectId: math9._id,
        topics: ['Matrix Inversion', 'Cramer Rule'],
      });
      const chCs4 = await Chapter.create({
        number: 4,
        title: 'Data and Repetition (Loops)',
        subjectId: cs10._id,
        topics: ['For Loop', 'While Loop', 'Nested Loops'],
      });

      // 5. Seed Sample Published YouTube Lectures
      await RecordedLecture.create([
        {
          title: 'Class 9 Physics - Equations of Motion (Kinematics)',
          description: 'Complete graphical proof of 1st, 2nd, and 3rd equations of motion for board exams.',
          youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          duration: '34:20',
          instructor: 'Prof. Tariq Mehmood',
          classId: classes['Class 9']._id,
          subjectId: phy9._id,
          chapterId: chPhy2._id,
          topic: 'Equations of Motion',
          notes: '1. vf = vi + at\n2. S = vi*t + 1/2 a*t^2\n3. 2aS = vf^2 - vi^2',
          isPublished: true,
          createdBy: adminUser._id,
        },
        {
          title: 'Class 9 Physics - Newton Laws & Pulley Tension',
          description: 'Understand F=ma, conservation of momentum, and vertical pulley derivations.',
          youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
          duration: '41:10',
          instructor: 'Prof. Tariq Mehmood',
          classId: classes['Class 9']._id,
          subjectId: phy9._id,
          chapterId: chPhy3._id,
          topic: 'Pulley Tension',
          notes: 'Always draw free body diagrams for both masses before solving.',
          isPublished: true,
          createdBy: adminUser._id,
        },
        {
          title: 'Class 9 Math - Cramer Rule & Matrix Inversion',
          description: 'Solve linear equations step-by-step for 4-mark board questions.',
          youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
          duration: '29:45',
          instructor: 'Sir Kamran Qureshi',
          classId: classes['Class 9']._id,
          subjectId: math9._id,
          chapterId: chMath1._id,
          topic: 'Cramer Rule',
          isPublished: true,
          createdBy: adminUser._id,
        },
        {
          title: 'Class 10 Computer Science - Loops in C Language',
          description: 'For, while, and do-while loops with board practical examples.',
          youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
          duration: '32:15',
          instructor: 'Maam Ayesha Khan',
          classId: classes['Class 10']._id,
          subjectId: cs10._id,
          chapterId: chCs4._id,
          topic: 'For Loop',
          isPublished: true,
          createdBy: adminUser._id,
        },
      ]);

      // 6. Seed Historical Past Papers (2024, 2025, 2026)
      await PastPaper.create([
        {
          title: 'Physics Class 9 Annual Paper 2024',
          classId: classes['Class 9']._id,
          boardId: boards['FBISE']._id,
          subjectId: phy9._id,
          examYear: 2024,
          examType: 'Annual',
          session: 'Annual',
          totalMarks: 65,
          fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          fileType: 'pdf',
          uploadedBy: adminUser._id,
        },
        {
          title: 'Physics Class 9 Annual Paper 2025',
          classId: classes['Class 9']._id,
          boardId: boards['FBISE']._id,
          subjectId: phy9._id,
          examYear: 2025,
          examType: 'Annual',
          session: 'Annual',
          totalMarks: 65,
          fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          fileType: 'pdf',
          uploadedBy: adminUser._id,
        },
        {
          title: 'Mathematics Class 9 Supplementary Paper 2026',
          classId: classes['Class 9']._id,
          boardId: boards['BISE Lahore']._id,
          subjectId: math9._id,
          examYear: 2026,
          examType: 'Supplementary',
          session: 'Supplementary',
          totalMarks: 75,
          fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          fileType: 'pdf',
          uploadedBy: adminUser._id,
        },
      ]);
    }

    return NextResponse.json({
      ok: true,
      message: 'Initial Admin & Academic data seeded successfully!',
      adminEmail: 'admin@paperpilot.ai',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Seed failed' },
      { status: 500 }
    );
  }
}