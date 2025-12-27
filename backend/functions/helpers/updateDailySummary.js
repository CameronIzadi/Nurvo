const db = require('../../shared/db/client');

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const getLocalDateKey = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getUtcBoundaryForLocalDate = (year, month, day, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  return new Date(Date.UTC(year, month, day) + offsetMs);
};

const resolveDateKey = ({ date, loggedAt, offsetMinutes }) => {
  if (date) return date;
  if (loggedAt) return getLocalDateKey(new Date(loggedAt), offsetMinutes);
  return null;
};

/**
 * Update daily summary when a meal is logged or deleted
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 *
 * @param {Object} event
 * @param {string} event.userId - User ID
 * @param {string} [event.date] - Date in YYYY-MM-DD format (local date)
 * @param {string} [event.logged_at] - Meal timestamp (ISO) for deriving local date
 * @param {number} [event.timezone_offset_minutes] - Client timezone offset
 * @param {string} [event.action] - 'add' or 'recalculate' (default: 'recalculate')
 * @param {Object} [event.meal] - Meal data for incremental add
 */
exports.handler = async (event) => {
  try {
    const {
      userId,
      date,
      logged_at: loggedAt,
      timezone_offset_minutes: timezoneOffsetMinutes,
      action = 'recalculate',
      meal,
    } = event;

    const dateKey = resolveDateKey({ date, loggedAt, offsetMinutes: timezoneOffsetMinutes });
    if (!userId || !dateKey) {
      return { success: false, error: 'Missing userId or date' };
    }

    // Validate date format
    const dateMatch = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!dateMatch) {
      return { success: false, error: 'Date must be YYYY-MM-DD' };
    }

    if (action === 'add' && meal) {
      // Incremental update - faster but less accurate if meals are deleted
      await db.query(
        `INSERT INTO daily_summaries (user_id, date, total_calories, total_protein_g, total_carbs_g, total_fat_g, meals_logged)
         VALUES ($1, $2, $3, $4, $5, $6, 1)
         ON CONFLICT (user_id, date) DO UPDATE SET
           total_calories = daily_summaries.total_calories + EXCLUDED.total_calories,
           total_protein_g = daily_summaries.total_protein_g + EXCLUDED.total_protein_g,
           total_carbs_g = daily_summaries.total_carbs_g + EXCLUDED.total_carbs_g,
           total_fat_g = daily_summaries.total_fat_g + EXCLUDED.total_fat_g,
           meals_logged = daily_summaries.meals_logged + 1,
           updated_at = NOW()`,
        [
          userId,
          dateKey,
          toNumber(meal.calories),
          toNumber(meal.protein_g),
          toNumber(meal.carbs_g),
          toNumber(meal.fat_g),
        ]
      );
    } else {
      // Full recalculation - accurate but slower
      const year = Number(dateMatch[1]);
      const month = Number(dateMatch[2]) - 1;
      const day = Number(dateMatch[3]);
      const startOfDay = getUtcBoundaryForLocalDate(year, month, day, timezoneOffsetMinutes);
      const endOfDay = new Date(startOfDay.getTime() + DAY_MS);

      const result = await db.query(
        `SELECT
           COALESCE(SUM(calories), 0) as total_calories,
           COALESCE(SUM(protein_g), 0) as total_protein_g,
           COALESCE(SUM(carbs_g), 0) as total_carbs_g,
           COALESCE(SUM(fat_g), 0) as total_fat_g,
           COUNT(*) as meals_logged
         FROM meals
         WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
        [userId, startOfDay, endOfDay]
      );

      const totals = result.rows[0];

      await db.query(
        `INSERT INTO daily_summaries (user_id, date, total_calories, total_protein_g, total_carbs_g, total_fat_g, meals_logged)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, date) DO UPDATE SET
           total_calories = EXCLUDED.total_calories,
           total_protein_g = EXCLUDED.total_protein_g,
           total_carbs_g = EXCLUDED.total_carbs_g,
           total_fat_g = EXCLUDED.total_fat_g,
           meals_logged = EXCLUDED.meals_logged,
           updated_at = NOW()`,
        [
          userId,
          dateKey,
          toNumber(totals.total_calories),
          toNumber(totals.total_protein_g),
          toNumber(totals.total_carbs_g),
          toNumber(totals.total_fat_g),
          toNumber(totals.meals_logged),
        ]
      );
    }

    return { success: true };
  } catch (error) {
    console.error('updateDailySummary error:', error);
    return { success: false, error: error.message };
  }
};
