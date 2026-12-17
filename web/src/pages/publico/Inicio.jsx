import { ArrowRight, CalendarClock, ClipboardCheck, GraduationCap, Handshake, ShoppingBag, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import heroi from '../../assets/hero.jpg'
import { useAuth } from '../../context/AuthContext'

const PASSOS = [
  { icone: ClipboardCheck, titulo: 'Diagnóstico', texto: '10 perguntas simples mostram em que fase seu negócio está e onde focar primeiro.' },
  { icone: GraduationCap, titulo: 'Trilha personalizada', texto: 'Sem negócio ainda? Trilha inicial. Já vende? Trilha acelerada com conteúdos avançados.' },
  { icone: CalendarClock, titulo: 'Mentoria', texto: 'Agende conversas com mentoras experientes em finanças, divulgação e formalização.' },
  { icone: ShoppingBag, titulo: 'Marketplace', texto: 'Monte sua loja, publique produtos e receba por PIX ou cartão.' },
  { icone: Handshake, titulo: 'Parceiros e crédito', texto: 'Conexão com SEBRAE, bancos e redes de apoio, de acordo com o seu perfil.' },
]

const DADOS = [
  { valor: '42%', texto: 'das mulheres tiveram pedidos de crédito negados' },
  { valor: '21%', texto: 'a menos: rendimento médio das empreendedoras em relação aos homens' },
  { valor: '17%', texto: 'menos tempo para o negócio por causa da dupla jornada' },
  { valor: '24%', texto: 'das mulheres negras empreendedoras têm negócio formalizado (contra 41% das brancas)' },
]

export default function Inicio() {
  const { usuario } = useAuth()
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-salvia-claro px-3 py-1 text-sm font-semibold text-salvia-escuro">
              <Sparkles className="h-4 w-4" aria-hidden /> Capacitação · Mentoria · Vendas
            </p>
            <h1 className="titulo-poster text-[2.6rem] min-[400px]:text-5xl sm:text-6xl lg:text-7xl">O sucesso é construído juntas.</h1>
            <p className="mt-6 max-w-xl text-lg text-tinta-suave sm:text-xl">
              Junte-se à comunidade que eleva mulheres empreendedoras. Linguagem simples, apoio de verdade e tudo em um só lugar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={usuario ? '/app' : '/cadastro'} className="inline-flex items-center gap-2 rounded-lg bg-terracota px-6 py-3.5 font-semibold text-white shadow-sm hover:bg-terracota-escuro">
                {usuario ? 'Ir para o meu painel' : 'Quero começar agora'} <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
              <Link to="/marketplace" className="inline-flex items-center gap-2 rounded-lg border border-areia bg-white px-6 py-3.5 font-semibold hover:border-tinta-fraca">
                Comprar de empreendedoras
              </Link>
            </div>
          </div>
          <div className="relative">
            <img src={heroi} alt="Cinco mulheres empreendedoras sorrindo ao redor de uma mesa, planejando um negócio" className="aspect-square w-full rounded-[2rem] object-cover shadow-2xl" />
            <div className="absolute -bottom-5 left-5 right-5 rounded-2xl bg-white/95 p-4 shadow-xl backdrop-blur sm:left-auto sm:w-72">
              <p className="text-sm font-semibold">Para mulheres de baixa renda, de periferias e do interior — e para quem vive a dupla jornada.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-tinta text-creme">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Por que esta plataforma existe</h2>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {DADOS.map((d) => (
              <div key={d.valor + d.texto} className="border-l-2 border-terracota pl-4">
                <dt className="font-display text-4xl font-extrabold text-white">{d.valor}</dt>
                <dd className="mt-1 text-creme/80">{d.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-xs text-creme/60">Fonte: Ministério das Mulheres, estudo do Dia Internacional do Empreendedorismo Feminino (2023).</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <h2 className="text-2xl font-extrabold sm:text-3xl">Como funciona</h2>
        <p className="mt-2 max-w-2xl text-tinta-suave">Do cadastro ao acompanhamento por métricas, cada passo foi pensado para reduzir barreiras.</p>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
            <li key={titulo} className="cartao p-5">
              <span className="text-xs font-bold text-tinta-fraca">PASSO {i + 1}</span>
              <Icone className="mt-3 h-7 w-7 text-terracota" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{titulo}</h3>
              <p className="mt-1 text-sm text-tinta-suave">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mb-16 max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-salvia px-8 py-10 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">Pronta para dar o próximo passo?</h2>
            <p className="mt-2 text-white/85">O cadastro é gratuito e leva menos de um minuto.</p>
          </div>
          <Link to={usuario ? '/app' : '/cadastro'} className="rounded-lg bg-white px-6 py-3.5 font-semibold text-salvia-escuro hover:bg-creme">{usuario ? 'Abrir painel' : 'Criar minha conta'}</Link>
        </div>
      </section>
    </>
  )
}
