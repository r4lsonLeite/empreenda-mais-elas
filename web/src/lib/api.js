// Cliente HTTP da plataforma.
// - A sessão fica num cookie httpOnly definido pelo servidor: o JavaScript nunca vê o token.
// - Requisições que alteram dados enviam o token CSRF (cookie legível csrf_access_token).
// - Nenhuma chave de API existe no frontend; tudo que é sensível fica no backend.
const BASE = '/api/v1'

function lerCookie(nome) {
  return document.cookie.split('; ').find((c) => c.startsWith(`${nome}=`))?.split('=')[1]
}

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.status = status
  }
}

let aoExpirarSessao = () => {}
export function definirAoExpirarSessao(fn) {
  aoExpirarSessao = fn
}

async function requisicao(metodo, caminho, corpo) {
  const cabecalhos = { Accept: 'application/json' }
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'
  if (metodo !== 'GET') {
    const csrf = lerCookie('csrf_access_token')
    if (csrf) cabecalhos['X-CSRF-TOKEN'] = decodeURIComponent(csrf)
  }
  let resposta
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      credentials: 'same-origin',
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
  } catch {
    throw new ErroApi('Sem conexão com o servidor. Verifique sua internet.', 0)
  }
  const dados = resposta.headers.get('content-type')?.includes('application/json') ? await resposta.json() : null
  if (!resposta.ok) {
    if (resposta.status === 401 && !caminho.startsWith('/auth/')) aoExpirarSessao()
    throw new ErroApi(dados?.message || `Erro ${resposta.status}`, resposta.status)
  }
  return dados
}

export const api = {
  get: (c) => requisicao('GET', c),
  post: (c, corpo = {}) => requisicao('POST', c, corpo),
  put: (c, corpo = {}) => requisicao('PUT', c, corpo),
  del: (c) => requisicao('DELETE', c),
}
