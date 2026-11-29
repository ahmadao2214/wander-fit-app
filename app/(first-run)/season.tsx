import { FirstRunLoading, FirstRunSeasonScreen } from '../../components/screens/onboarding'
import { useFirstRunSeason } from '../../hooks/useFirstRunScreens'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'

/** First Run step: the screen, from the draft through `useFirstRunSeason`. */
export default function FirstRunSeason() {
  const adapted = useFirstRunSeason()
  if (!adapted.ready) return <FirstRunLoading scheme={FIRST_RUN_SCHEME} />
  return <FirstRunSeasonScreen {...adapted.props} />
}
