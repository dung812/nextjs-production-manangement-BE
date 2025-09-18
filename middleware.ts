import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

// Global CORS for all API routes
export function middleware(request: NextRequest) {
	// Only handle API paths
	if (!request.nextUrl.pathname.startsWith('/api/')) {
		return NextResponse.next();
	}

	const response = NextResponse.next();

	// Permissive CORS: allow any origin to access the API
	response.headers.set('Access-Control-Allow-Origin', '*');
	response.headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
	response.headers.set(
		'Access-Control-Allow-Headers',
		'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-CSRF-Token, Accept-Version, Content-Length, Content-MD5, Date, X-Api-Version'
	);
	response.headers.set('Access-Control-Max-Age', '86400');

	// For preflight requests, reply immediately
	if (request.method === 'OPTIONS') {
		return new NextResponse(null, { status: 204, headers: response.headers });
	}

	return response;
}

// Only run on API routes
export const config = {
	matcher: ['/api/:path*'],
};


