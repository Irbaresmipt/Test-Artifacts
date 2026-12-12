import http from 'k6/http';
import { check } from 'k6';


const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'quotes is a non-empty array': (r) => {
      try {
        const quotes = r.json('quotes');
        return Array.isArray(quotes) && quotes.length > 0;
      } catch (_) {
        return false;
      }
    },
  });
}
