// Reusable Card component
import { motion } from 'framer-motion'

const Card = ({
  children,
  className = '',
  hover = false,
  animate = true,
  delay = 0,
  onClick
}) => {
  const base = hover ? 'glass-card-hover' : 'glass-card'

  if (!animate) {
    return (
      <div className={`${base} ${className}`} onClick={onClick}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className={`${base} ${className}`}
      onClick={onClick}
      whileTap={onClick ? { scale: 0.98 } : undefined}>
      {children}
    </motion.div>
  )
}

export default Card
