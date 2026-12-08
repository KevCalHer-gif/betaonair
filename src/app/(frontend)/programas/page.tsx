import ProgramCarousel, { type ProgramCarouselItem } from '../../../components/ui/ProgramCarousel'
import { getPrograms } from '../../../lib/api/programs'
import { getProgramSchedule } from '../../../lib/schedule'

export const dynamic = 'force-dynamic'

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
    <main className="page">
      <h1 className="rocks" style={{ fontSize: 'clamp(2rem, 6vw, 3rem)', margin: '0 0 8px' }}>
        Programas
      </h1>
      <p style={{ color: 'var(--muted)', margin: '0 0 16px' }}>
        Desliza para ver todos. Cada programa tiene su horario y sus episodios.
      </p>
      <section className="blk">
        <ProgramCarousel items={items} />
      </section>
    </main>
  )
}
