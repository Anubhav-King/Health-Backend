// utils/dateRange.js
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek.js";
dayjs.extend(isoWeek);

export function getDateRangeFromPeriod(period, refDate = new Date()) {
  const base = dayjs(refDate).startOf("day");

  let start, end;

  switch (period) {
    case "daily":
    case "today":
      start = base;
      end = base.add(1, "day");
      break;

    case "yesterday":
      start = base.subtract(1, "day");
      end = base;
      break;

    case "weekly":
    case "wtd":
      start = base.startOf("week"); // ISO week starts on Monday
      end = base.add(1, "day");
      break;

    case "monthly":
    case "mtd":
      start = base.startOf("month");
      end = base.add(1, "day");
      break;

    case "lastMonth":
      const prevMonth = base.subtract(1, "month");
      start = base.startOf("month");
      end = base.endOf("month");
      break;

    default:
      // fallback for specific date
      start = base;
      end = base.add(1, "day");
  }

  return {
    startDate: start.toDate(),
    endDate: end.toDate(),
  };
}
