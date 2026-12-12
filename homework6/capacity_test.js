import http from 'k6/http';
import { check, fail } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

const RATES = (__ENV.RATES || '250,350,450,550,650').split(',').map(Number);
const STEP_SEC = 30;
const RAMP_SEC = 2;


const QUOTES_SHARE_IN_READS = 0.625;

function arrivalScenario(share, execName) {
  const rate = (rps) => Math.round(rps * share);
  const stages = [{ target: rate(RATES[0]), duration: `${STEP_SEC}s` }];
  for (const rps of RATES.slice(1)) {
    stages.push({ target: rate(rps), duration: `${RAMP_SEC}s` });
    stages.push({ target: rate(rps), duration: `${STEP_SEC - RAMP_SEC}s` });
  }
  return {
    executor: 'ramping-arrival-rate',
    startRate: rate(RATES[0]),
    timeUnit: '1s',
    preAllocatedVUs: 50,
    maxVUs: 300,
    stages,
    exec: execName,
  };
}

export const options = {
  scenarios: {
    reads: arrivalScenario(0.8, 'reads'),
    writes: arrivalScenario(0.1, 'writes'),
  },
  thresholds: {
    http_req_duration: ['p(95)<150', 'p(99)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:GET /api/quotes}': ['p(95)<150', 'p(99)<300'],
    'http_req_duration{name:GET /api/ratings}': ['p(95)<150', 'p(99)<300'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<150', 'p(99)<300'],
    'http_req_duration{name:POST /api/ratings}': ['p(95)<150', 'p(99)<300'],
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function body(r, predicate) {
  try {
    return Boolean(predicate(r.json()));
  } catch (_) {
    return false;
  }
}

export function setup() {
  const creds = JSON.stringify({
    username: `load_${Date.now()}`,
    password: 'k6-Passw0rd!',
  });

  const reg = http.post(`${BASE_URL}/api/users`, creds, {
    headers: JSON_HEADERS, tags: { name: 'POST /api/users' },
  });
  if (!check(reg, {
    'register: status 201': (r) => r.status === 201,
    'register: has id': (r) => body(r, (b) => b.id > 0),
  })) fail(`registration failed: ${reg.status} ${reg.body}`);

  const login = http.post(`${BASE_URL}/api/users/token/login`, creds, {
    headers: JSON_HEADERS, tags: { name: 'POST /api/users/token/login' },
  });
  if (!check(login, {
    'login: status 200': (r) => r.status === 200,
    'login: has token': (r) => body(r, (b) => b.token.length > 0),
  })) fail(`login failed: ${login.status} ${login.body}`);

  return { token: login.json('token') };
}

function currentStage() {
  const sec = (Date.now() - exec.scenario.startTime) / 1000;
  if (sec % STEP_SEC < RAMP_SEC) return 'ramp';
  return String(Math.min(Math.floor(sec / STEP_SEC) + 1, RATES.length));
}

function params(data, name, stage) {
  return {
    headers: { ...JSON_HEADERS, Authorization: `Token ${data.token}` },
    tags: { name, stage },
    timeout: '10s',
  };
}

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export function reads(data) {
  const stage = currentStage();

  if (Math.random() < QUOTES_SHARE_IN_READS) {
    const res = http.get(`${BASE_URL}/api/quotes`, {
      tags: { name: 'GET /api/quotes', stage },
      timeout: '10s',
    });
    check(res, {
      'quotes: status 200': (r) => r.status === 200,
      'quotes: non-empty array': (r) => body(r, (b) => b.quotes.length > 0),
    }, { stage });
  } else {
    const res = http.get(`${BASE_URL}/api/ratings`, params(data, 'GET /api/ratings', stage));
    check(res, {
      'ratings list: status 200': (r) => r.status === 200,
      'ratings list: is array': (r) => body(r, (b) => Array.isArray(b.ratings)),
    }, { stage });
  }
}

export function writes(data) {
  const stage = currentStage();

  const restrictions = {
    maxCaloriesPerSlice: randInt(400, 1200),
    mustBeVegetarian: Math.random() < 0.5,
    minNumberOfToppings: 2,
    maxNumberOfToppings: randInt(2, 6),
  };

  const pizzaRes = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions),
    params(data, 'POST /api/pizza', stage));
  const pizzaOk = check(pizzaRes, {
    'pizza: status 200': (r) => r.status === 200,
    'pizza: has pizza.id': (r) => body(r, (b) => b.pizza.id > 0),
  }, { stage });
  if (!pizzaOk) return;

  const pizzaId = pizzaRes.json('pizza.id');
  const stars = randInt(1, 5);

  const rateRes = http.post(`${BASE_URL}/api/ratings`,
    JSON.stringify({ pizza_id: pizzaId, stars }),
    params(data, 'POST /api/ratings', stage));
  check(rateRes, {
    'rating: status 201': (r) => r.status === 201,
    'rating: echoes pizza_id and stars': (r) =>
      body(r, (b) => b.pizza_id === pizzaId && b.stars === stars),
  }, { stage });
}
