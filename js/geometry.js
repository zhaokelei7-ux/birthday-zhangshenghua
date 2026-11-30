export const SCENE = { width: 360, height: 480 };

export const CAKE = {
  cx: 180,
  cy: 300,
  centerRadius: 55,
  middleOuter: 115,
  outerRadius: 165,
};

export const RING_COUNTS = { outer: 20, middle: 7, center: 1 };

export const TEAM_ORDER = ['冲刺队', '战神队', '超越队', '力量队'];

const OUTER_COUNT = RING_COUNTS.outer;
const MIDDLE_COUNT = RING_COUNTS.middle;
const MIDDLE_STEP = 360 / MIDDLE_COUNT;
const MIDDLE_OFFSET = -9;

function round(value) {
  return Math.round(value * 1000000) / 1000000;
}

export function polar(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: round(cx + r * Math.cos(rad)),
    y: round(cy + r * Math.sin(rad)),
  };
}

export function buildLayout(people) {
  const classmates = people.filter((person) => person.group === 'classmate');
  const volunteers = people.filter((person) => person.group === 'volunteer');
  const teachers = people.filter((person) => person.group === 'teacher');

  if (classmates.length !== OUTER_COUNT) {
    throw new Error(`同学数量应为 ${OUTER_COUNT}，实际 ${classmates.length}`);
  }
  if (volunteers.length !== MIDDLE_COUNT) {
    throw new Error(`志工数量应为 ${MIDDLE_COUNT}，实际 ${volunteers.length}`);
  }
  if (teachers.length !== 1) {
    throw new Error(`班主任数量应为 1，实际 ${teachers.length}`);
  }

  for (const team of TEAM_ORDER) {
    const members = classmates.filter((person) => person.team === team);
    if (members.length !== 5) {
      throw new Error(`${team} 应有 5 位同学，实际 ${members.length}`);
    }
  }

  const layout = [];
  const outerStep = 360 / OUTER_COUNT;

  classmates.forEach((person, index) => {
    const startAngle = index * outerStep;
    const endAngle = startAngle + outerStep;
    layout.push({
      ...person,
      ring: 'outer',
      index,
      startAngle,
      endAngle,
      labelAngle: startAngle + outerStep / 2,
      labelRadius: 144,
    });
  });

  volunteers.forEach((person, index) => {
    const startAngle = MIDDLE_OFFSET + index * MIDDLE_STEP;
    const endAngle = startAngle + MIDDLE_STEP;
    layout.push({
      ...person,
      ring: 'middle',
      index,
      startAngle,
      endAngle,
      labelAngle: startAngle + MIDDLE_STEP / 2,
      labelRadius: 86,
    });
  });

  const teacher = teachers[0];
  layout.push({
    ...teacher,
    ring: 'center',
    index: 0,
    startAngle: 0,
    endAngle: 360,
    labelAngle: 0,
    labelRadius: 0,
  });

  return layout;
}
