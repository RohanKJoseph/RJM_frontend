export const TZ =
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export const PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "This week" },
  { key: "lastWeek", label: "Last week" },
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
];

export function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function endOfDay(date) {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

export function addDays(date, days) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

export function startOfWeek(date) {
  const value = startOfDay(date);
  const offset = (value.getDay() + 6) % 7;
  value.setDate(value.getDate() - offset);
  return value;
}

export function startOfMonth(date) {
  const value = startOfDay(date);
  value.setDate(1);
  return value;
}

export function getPresetRange(preset, now = new Date()) {
  switch (preset) {
    case "today":
      return { from: startOfDay(now), to: now };

    case "yesterday":
      return {
        from: addDays(startOfDay(now), -1),
        to: startOfDay(now),
      };

    case "week":
      return { from: startOfWeek(now), to: now };

    case "lastWeek": {
      const weekStart = startOfWeek(now);
      return { from: addDays(weekStart, -7), to: weekStart };
    }

    case "month":
      return { from: startOfMonth(now), to: now };

    case "lastMonth": {
      const monthStart = startOfMonth(now);
      const previousStart = new Date(monthStart);
      previousStart.setMonth(previousStart.getMonth() - 1);
      return { from: previousStart, to: monthStart };
    }

    default:
      return { from: addDays(startOfDay(now), -6), to: now };
  }
}

export function shiftRange({ from, to }, direction) {
  const duration = to.getTime() - from.getTime();

  return {
    from: new Date(from.getTime() + direction * duration),
    to: new Date(to.getTime() + direction * duration),
  };
}

export function toInputDate(date) {
  const value = new Date(date);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 10);
}

export function inputDateToStart(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function inputDateToEnd(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59, 999);
}

export function formatDuration(value) {
  const seconds = Math.max(0, Math.round(Number(value) || 0));

  if (seconds < 60) {
    return `${seconds}s`;
  }

  const totalMinutes = Math.round(seconds / 60);

  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;

  if (value < 1024) {
    return `${value} B`;
  }

  const units = ["KB", "MB", "GB", "TB"];
  let size = value / 1024;
  let index = 0;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[index]}`;
}

export function formatTime(timestamp) {
  if (!timestamp) return "--:--";

  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(timestamp) {
  if (!timestamp) return "";

  return new Date(timestamp).toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDay(dateKey) {
  if (!dateKey) return "";

  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString([], {
    day: "2-digit",
    month: "short",
  });
}

export function formatRangeLabel(from, to) {
  if (!from || !to) return "";

  const lastInstant = new Date(to.getTime() - 1);

  if (from.toDateString() === lastInstant.toDateString()) {
    return from.toLocaleDateString([], {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  // Ranges end at an exclusive boundary (e.g. last week ends Monday
  // 00:00), so label the final instant that is actually included.
  const sameYear = from.getFullYear() === lastInstant.getFullYear();

  const start = from.toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });

  const end = lastInstant.toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return `${start} – ${end}`;
}

export function percentChange(current, previous) {
  if (!previous) return null;

  return Math.round(((current - previous) / previous) * 100);
}
