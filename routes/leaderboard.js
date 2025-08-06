import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import dailyProgress from "../models/DailyProgress.js";
import User from "../models/User.js";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek.js";
import { getDateRangeFromPeriod } from "../utils/dateRange.js";
dayjs.extend(isoWeek);

const router = express.Router();

router.get("/", authenticateUser, async (req, res) => {
  try {
    const { period, referenceDate } = req.query;
    //console.log('📥 Incoming request for LB:', { period, referenceDate});
    const baseDate = referenceDate ? referenceDate : new Date();
    const { startDate, endDate } = getDateRangeFromPeriod(period, baseDate);

    let matchQuery = {
      date: { $gte: startDate, $lt: endDate }
    };
    //console.log("Start Date for LB", startDate);
    //console.log("End Date for LB", endDate);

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
