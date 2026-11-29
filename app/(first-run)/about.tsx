import { FirstRunLoading, FirstRunAboutScreen } from '../../components/screens/onboarding'
import { useFirstRunAbout } from '../../hooks/useFirstRunScreens'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'

/** First Run step: the screen, from the draft through `useFirstRunAbout`. */
export default function FirstRunAbout() {
  const adapted = useFirstRunAbout()
  if (!adapted.ready) return <FirstRunLoading scheme={FIRST_RUN_SCHEME} />
  return <FirstRunAboutScreen {...adapted.props} />
}
