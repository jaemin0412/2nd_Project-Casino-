const BASE_URL = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include', // Spring HttpSession 쿠키 전송 필수
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })

  if (res.status === 401) {
    throw new Error('UNAUTHORIZED')
  }

  const json = await res.json()

  // Spring ApiResponse 구조에 맞게 실제 데이터 추출 (필드명은 백엔드에 맞춰 수정)
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'API 요청 실패')
  }

  return json.data ?? json
}

// 내 보유 칩 + 스탯 + 랭크 정보 조회 (URL은 백엔드 컨트롤러에 맞춰 변경)
export function fetchMyHudStatus() {
  return request('/users/me/status', { method: 'GET' })
}