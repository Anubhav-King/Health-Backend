import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import dailyProgress from "../models/DailyProgress.js";
import User from "../models/User.js";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek.js";
dayjs.extend(isoWeek);

const router = express.Router();

router.get("/", authenticateUser, async (req, res) => {
  try {
    const { period } = req.query;

    let matchQuery = {};

    if (period === "daily") {
      matchQuery.date = {
        $gte: dayjs().startOf("day").toDate(),
        $lte: dayjs().endOf("day").toDate(),
      };
    } else if (period === "yesterday") {
      matchQuery.date = {
        $gte: dayjs().subtract(1, "day").startOf("day").toDate(),
        $lte: dayjs().subtract(1, "day").endOf("day").toDate(),
      };
    } else if (period === "weekly" || period === "wtd") {
      matchQuery.date = {
        $gte: dayjs().startOf("week").toDate(),
        $lte: dayjs().endOf("day").toDate(),
      };
    } else if (period === "monthly" || period === "mtd") {
      matchQuery.date = {
        $gte: dayjs().startOf("month").toDate(),
        $lte: dayjs().endOf("day").toDate(),
      };
    }

    const aggregation = [
      {
        $lookup: {
          from: "dailyprogresses",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                ...(Object.keys(matchQuery).length ? { date: matchQuery.date } : {}),
                $expr: { $eq: ["$user", "$$userId"] },
              },
            },
            {
              $group: {
                _id: "$user",
                totalSteps: { $sum: "$steps" },
                totalSkipping: { $sum: "$skipping" },
              },
            },
          ],
          as: "progress",
        },
      },
      {
        $addFields: {
          totalSteps: {
            $ifNull: [{ $arrayElemAt: ["$progress.totalSteps", 0] }, 0],
          },
          totalSkipping: {
            $ifNull: [{ $arrayElemAt: ["$progress.totalSkipping", 0] }, 0],
          },
        },
      },
      {
        $project: {
          name: 1,
          mobile: 1,
          totalSteps: 1,
          totalSkipping: 1,
        },
      },
      {
        $sort: { totalSteps: -1 },
      },
    ];

    const leaderboard = await User.aggregate(aggregation);
    res.json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
