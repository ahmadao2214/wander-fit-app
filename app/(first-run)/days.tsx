import { FirstRunLoading, FirstRunDaysScreen } from '../../components/screens/onboarding'
import { useFirstRunDays } from '../../hooks/useFirstRunScreens'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'

/** First Run step: the screen, from the draft through `useFirstRunDays`. */
export default function FirstRunDays() {
  const adapted = useFirstRunDays()
  if (!adapted.ready) return <FirstRunLoading scheme={FIRST_RUN_SCHEME} />
  return <FirstRunDaysScreen {...adapted.props} />
}
