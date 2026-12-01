import { config } from '../config';

export async function fetchHealth() {
  const response = await fetch(`${config.apiUrl}/api/health`);
  return response.json();
}
