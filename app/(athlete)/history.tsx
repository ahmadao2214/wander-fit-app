import { useRouter } from 'expo-router'
import { HistoryEmptyScreen } from '../../components/screens/record/HistoryEmptyScreen'
import { HistoryScreen } from '../../components/screens/record/HistoryScreen'
import { RecordLoadingScreen } from '../../components/screens/record/RecordLoadingScreen'
import { useHistoryScreen } from '../../hooks/useHistoryScreen'

/**
 * History tab. Before the first finished session it is the board screen with
 * the play already drawn (History empty); after, an instrument screen listing
 * sessions by week, with progress and weeks on plan under the title.
 *
 * `hostTabBar`: the tab layout still draws the tab bar until slice 3 swaps it.
 */
export default function HistoryPage() {
  const router = useRouter()
  const { sport, scheme, state } = useHistoryScreen()

  if (state.kind === 'loading') {
    return <RecordLoadingScreen sport={sport} scheme={scheme} testID="history-loading" />
  }

  if (state.kind === 'empty') {
    return (
      <HistoryEmptyScreen
        sport={sport}
        scheme={scheme}
        hostTabBar
        onStartWorkout={() => router.navigate('/(athlete)')}
      />
    )
  }

  return <HistoryScreen sport={sport} scheme={scheme} hostTabBar weeks={state.weeks} summary={state.summary} />
}
