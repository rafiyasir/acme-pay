// A group needs this many people to have a band and outliers (P6).
export const MIN_BAND_HEADCOUNT = 5;

// Group statistics cover every employee of a group, so search and filters never change a median (P3).
// `groupCondition` may only leave out whole groups, never members of one.
export function scoredEmployees(groupCondition = '') {
  return `
  WITH group_stats AS (
    SELECT job_title, country, count(*) AS headcount,
      min(salary) AS min_salary, max(salary) AS max_salary,
      percentile_cont(0.25) WITHIN GROUP (ORDER BY salary) AS p25,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY salary) AS median,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY salary) AS p75
    FROM employees
    ${groupCondition}
    GROUP BY job_title, country
  ),
  scored AS (
    SELECT employees.*, headcount, min_salary, max_salary,
      p25, median, p75, (salary - median) / median AS vs_median,
      -- Compared as salary * 100 against median * 102, which is exact, unlike median * 1.02.
      -- float8, because a large salary times 100 does not fit in an integer.
      CASE
        WHEN salary * 100::float8 > median * 102 THEN 'above'
        WHEN salary * 100::float8 < median * 98 THEN 'below'
        ELSE 'at'
      END AS pay_position,
      -- Nobody in a small group counts as an outlier (P6).
      headcount >= ${MIN_BAND_HEADCOUNT}
        AND (salary < p25 - 1.5 * (p75 - p25) OR salary > p75 + 1.5 * (p75 - p25)) AS is_outlier
    FROM employees
    JOIN group_stats USING (job_title, country)
  )
`;
}

export const VS_MEDIAN_PERCENT = 'round((vs_median * 100)::numeric, 1)::float8';
