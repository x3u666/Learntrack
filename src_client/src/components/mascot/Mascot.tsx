// ============================================================
// LearnTrack — компонент маскота-крабика
// 6 состояний (mood) с CSS-анимациями
// ============================================================

import crabCelebrate from '../../assets/mascot/crab_celebrate.png'
import crabLove      from '../../assets/mascot/crab_love.png'
import crabCoffee    from '../../assets/mascot/crab_coffe.png'
import crabNormal    from '../../assets/mascot/crab_normal.png'
import crabShiny     from '../../assets/mascot/crab_shiny.png'
import './mascot.css'

export type MascotMood = 'idle' | 'happy' | 'alert' | 'celebrate' | 'think' | 'walk'

interface MascotProps {
  mood?: MascotMood
  phrase?: string
  size?: number  // ширина в px, высота пропорционально
}

const MOOD_IMAGE: Record<MascotMood, string> = {
  idle:      crabCoffee,
  happy:     crabLove,
  alert:     crabShiny,
  celebrate: crabCelebrate,
  think:     crabNormal,
  walk:      crabNormal,
}

export default function Mascot({ mood = 'idle', phrase, size = 80 }: MascotProps) {
  return (
    <div className="mascot-wrapper">
      <div className={`mascot-img mascot-${mood}`}>
        <img
          src={MOOD_IMAGE[mood]}
          alt="Крабик"
          style={{ width: size, height: 'auto' }}
          draggable={false}
        />
      </div>
      {phrase && (
        <div className="mascot-phrase">
          {phrase}
        </div>
      )}
    </div>
  )
}