import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { authStore } from '../../lib/authStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const COOKIE_NAME = 'fff_admin_session';

// GET: Check current authentication status
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    const isAuthenticated = authStore.isValidSession(token);
    return NextResponse.json({
      authenticated: isAuthenticated,
      username: isAuthenticated ? authStore.getAdminUsername() : null,
    });
  } catch (error) {
    return NextResponse.json(
      { authenticated: false, error: 'Failed to verify session', details: String(error) },
      { status: 500 }
    );
  }
}

// POST: Login user
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const isValid = authStore.verifyCredentials(String(username).trim(), String(password).trim());
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const token = authStore.createSession();
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: false, // Set to true in HTTPS production
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return NextResponse.json({
      success: true,
      username: authStore.getAdminUsername(),
      message: 'Authentication successful',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to authenticate', details: String(error) },
      { status: 500 }
    );
  }
}

// PUT: Change Admin Username & Password
export async function PUT(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!authStore.isValidSession(token)) {
      return NextResponse.json({ error: 'Unauthorized session' }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newUsername, newPassword } = body;

    if (!currentPassword) {
      return NextResponse.json({ error: 'Current password is required to save changes' }, { status: 400 });
    }

    const result = authStore.updateCredentials(currentPassword, newUsername, newPassword);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      username: authStore.getAdminUsername(),
      message: 'Admin credentials updated successfully!',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update credentials', details: String(error) },
      { status: 500 }
    );
  }
}

// DELETE: Logout
export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (token) {
      authStore.destroySession(token);
    }

    cookieStore.delete(COOKIE_NAME);

    return NextResponse.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to logout', details: String(error) },
      { status: 500 }
    );
  }
}
