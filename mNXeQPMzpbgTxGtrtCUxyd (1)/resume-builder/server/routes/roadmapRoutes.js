// PATH: resume-builder/server/routes/roadmapRoutes.js
import express from 'express';
import protect from '../middlewares/authMiddleware.js';

const router = express.Router();

const title = (s='') => s.replace(/[\W_]+/g, ' ').trim().toLowerCase();

router.post('/', protect, async (req, res) => {
  try {
    const { missingSkills = [], weeks = 4 } = req.body;

    const distinct = Array.from(new Set(missingSkills.map(title))).slice(0, 10);

    const roadmap = distinct.map((skill) => {
      const plan = [];
      for (let w = 1; w <= Math.max(1, Math.min(weeks, 8)); w++) {
        plan.push({
          week: w,
          summary:
            w === 1
              ? `Basics of ${skill} — core concepts, syntax, mental model.`
              : w === 2
              ? `Hands-on: build 1–2 mini features using ${skill}.`
              : w === 3
              ? `Deep dive: best practices, testing and common pitfalls in ${skill}.`
              : `Capstone: a small project using ${skill} integrated with your stack.`,
          checkpoints: [
            `Create notes for ${skill} terminology.`,
            `Write at least 2 code snippets or functions using ${skill}.`,
            `Peer-review or self-review the code for clarity.`,
          ],
        });
      }
      return {
        skill,
        plan,
        outcome: `By week ${Math.max(1, Math.min(weeks, 8))}, you should be able to implement small to medium features using ${skill} with confidence.`,
      };
    });

    res.json({ roadmap });
  } catch (e) {
    console.error('roadmap error:', e.message);
    res.status(500).json({ message: 'Failed to create roadmap' });
  }
});

export default router;
