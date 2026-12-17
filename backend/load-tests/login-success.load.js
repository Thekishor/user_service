import http from 'k6/http';
import { check, sleep } from 'k6';

// Test configuration
export const options = {
    vus: 10,
    duration: '30s',
};

export default function loginSuccess() {

    const identifier = __ENV.VALID_IDENTIFIER;
    const password = __ENV.VALID_PASSWORD;

    if (!identifier || !password) {
        throw new Error('VALID_IDENTIFIER and VALID_PASSWORD environment variables must be set', 400, 'INVALID_ENV_VARS');
    }

    const url = 'http://localhost:5000/api/v1/auth/login';

    const params = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    const payload = JSON.stringify({ identifier, password });

    const response = http.post(url, payload, params);

    if (response.status !== 200) {
        throw new Error('Failed to login', 500, 'LOGIN_FAILED');
    }

    check(response, {
        'status is 200': (r) => r.status === 200,
        'response time below 1000ms': (r) => r.timings.duration < 1000,
        'response is JSON': (r) => r.headers['Content-Type']?.includes('application/json'),
    });

    sleep(1);
}