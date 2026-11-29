import { FirstRunLoading, FirstRunSportScreen } from '../../components/screens/onboarding'
import { useFirstRunSport } from '../../hooks/useFirstRunScreens'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'

/** First Run step: the screen, from the draft through `useFirstRunSport`. */
export default function FirstRunSport() {
  const adapted = useFirstRunSport()
  if (!adapted.ready) return <FirstRunLoading scheme={FIRST_RUN_SCHEME} />
  return <FirstRunSportScreen {...adapted.props} />
}
