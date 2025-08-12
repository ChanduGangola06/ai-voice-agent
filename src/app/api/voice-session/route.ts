import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, sessionId } = body;

    // This could be used for session management, authentication, etc.
    switch (action) {
      case 'create':
        // Create new session logic
        return NextResponse.json({ 
          sessionId: `session-${Date.now()}`,
          wsUrl: 'ws://localhost:8000/ws/voice'
        });
        
      case 'destroy':
        // Destroy session logic
        return NextResponse.json({ success: true });
        
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    wsUrl: 'ws://localhost:8000/ws/voice'
  });
}