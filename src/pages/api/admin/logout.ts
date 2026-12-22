import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ cookies, redirect }) => {
  cookies.delete('adm', { path: '/' });
  return redirect('/dashboard/login', 303);
};
