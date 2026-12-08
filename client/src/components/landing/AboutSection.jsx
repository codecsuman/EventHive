import SectionFrame from './SectionFrame.jsx'

export default function AboutSection({ section, muted }) {
  const text = section.content?.text?.trim()

  return (
    <SectionFrame id="section-about" title={section.title} muted={muted}>
      {text ? (
        <p className="max-w-3xl whitespace-pre-line text-base leading-7 text-stone-600">
          {text}
        </p>
      ) : (
        <p className="text-sm text-stone-500">Details coming soon.</p>
      )}
    </SectionFrame>
  )
}
