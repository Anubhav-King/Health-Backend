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
    const { period, referenceDate } = req.query;
    const baseDate = referenceDate ? dayjs(referenceDate) : dayjs();


    let matchQuery = {};

    if (period === "daily") {
      matchQuery.date = {
        $gte: baseDate.startOf("day").toDate(),
        $lte: baseDate.endOf("day").toDate(),
      };
    } else if (period === "yesterday") {
      matchQuery.date = {
        $gte: baseDate.subtract(1, "day").startOf("day").toDate(),
        $lte: baseDate.subtract(1, "day").endOf("day").toDate(),
      };
    } else if (period === "weekly" || period === "wtd") {
      matchQuery.date = {
        $gte: baseDate.startOf("week").toDate(),
        $lte: baseDate.endOf("day").toDate(),
      };
    } else if (period === "monthly" || period === "mtd") {
      matchQuery.date = {
        $gte: baseDate.startOf("month").toDate(),
        $lte: baseDate.endOf("day").toDate(),
      };
    } else if (period === "lastMonth") {
      const today = dayjs(); // Always use actual current date
      matchQuery.date = {
        $gte: today.subtract(1, "month").startOf("month").toDate(),
        $lte: today.subtract(1, "month").endOf("month").toDate(),
      };
    }

    const skippingWeight = 50;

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
        $addFields: {
          combinedScore: {
            $add: [
              "$totalSteps",
              { $multiply: ["$totalSkipping", skippingWeight] },
            ],
          },
        },
      },
      {
        $project: {
          name: 1,
          mobile: 1,
          totalSteps: 1,
          totalSkipping: 1,
          combinedScore: 1,
        },
      },
      {
        $sort: { combinedScore: -1 },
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
