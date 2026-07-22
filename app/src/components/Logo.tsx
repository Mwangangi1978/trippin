export function Logo({ height = 30 }: { height?: number }) {
  return (
    <img
      src="/assets/trippin-glasses.png"
      alt="trippin'"
      height={height}
      style={{ width: 'auto', display: 'block' }}
    />
  )
}
