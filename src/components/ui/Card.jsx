/**
 * Superficie con borde fino.
 *
 * @param {object} props
 * @param {keyof JSX.IntrinsicElements} [props.as]
 */
export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`rounded-[20px] border border-line bg-surface ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
