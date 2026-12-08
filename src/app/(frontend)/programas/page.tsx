import ProgramCarousel, { type ProgramCarouselItem } from '../../../components/ui/ProgramCarousel'
import { getPrograms } from '../../../lib/api/programs'
import { getProgramSchedule } from '../../../lib/schedule'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Programas',
  description: 'Todos los programas de Beta On Air: horarios, episodios y transmisiones en vivo desde La Paz.',
}

export default async function ProgramasPage() {
  const programas = await getPrograms()

  const items: ProgramCarouselItem[] = programas.map((p) => {
    const schedule = getProgramSchedule(p.slug || '')
    const logo = p.logo as { url?: string; sizes?: { program_logo?: { url?: string } } } | null
    return {
      slug: p.slug || '',
      title: p.title,
      logoUrl: logo?.sizes?.program_logo?.url || logo?.url || '',
      description: p.description || '',
      scheduleLabel: schedule ? `${schedule.daysLabel} · ${schedule.timeRange}` : null,
    }
  })

  return (
    <main className="page-in">
      <div className="pagehead fade-in-up">
        <h1 className="rocks">Programas</h1>
        <p>Desliza para ver todos. Cada programa tiene su horario y sus episodios.</p>
      </div>
      <section className="blk fade-in-up">
        <ProgramCarousel items={items} />
      </section>
    </main>
  )
}
