import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Forward to MCP server
    const response = await fetch(process.env.MCP_SERVER_URL || 'http://localhost:3030/api/stats')

    if (!response.ok) {
      return NextResponse.json({ totalRecordCount: 0 })
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ totalRecordCount: 0 })
  }
}

