export const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const toDateOnly = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export const isDueToday = (dateValue) => {
  const target = toDateOnly(dateValue);
  if (!target) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return target.getTime() === today.getTime();
};

export const isDueTomorrow = (dateValue) => {
  const target = toDateOnly(dateValue);
  if (!target) return false;
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return target.getTime() === tomorrow.getTime();
};

export const formatDueLabel = (dateValue) => {
  if (!dateValue) return "No due date";
  if (isDueToday(dateValue)) return "Due today";
  if (isDueTomorrow(dateValue)) return "Due tomorrow";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "Not specified";
  return `Due ${d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })}`;
};

export const formatRelativeDate = (dateValue) => {
  if (!dateValue) return "Recently";
  const target = toDateOnly(dateValue);
  if (!target) return "Recently";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  if (target.getTime() === today.getTime()) return "Today";
  if (target.getTime() === yesterday.getTime()) return "Yesterday";
  return new Date(dateValue).toLocaleDateString();
};
