/* cspell:disable */
import { Icon, DARK } from './Layout'

// toast = { text, error? } أو null لما يكون مخفي
export default function Toast({ toast }) {
  const isError = toast?.error
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-[70] flex justify-center">
      <div
        className={`flex items-center gap-3 rounded-xl px-7 py-3.5 text-sm text-white shadow-lg transition-opacity duration-300 ${
          toast ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ background: DARK }}
      >
        <Icon
          name={isError ? 'ban' : 'check'}
          size={22}
          style={{ color: isError ? '#FF6467' : '#00C950' }}
        />
        <span>{toast?.text}</span>
      </div>
    </div>
  )
}