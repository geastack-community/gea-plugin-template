import { ReactiveComponent, mount } from '@geastack/core'
import { Counter, osName } from '@your-scope/example'

export class App extends ReactiveComponent {
  template() {
    // Example only: a real app creates the native object once and keeps it.
    const counter = new Counter(40)
    counter.increment(2)
    const value = counter.value
    counter.dispose()

    return (
      <div class="app">
        <span class="title">{osName()}</span>
        <span class="copy">{value}</span>
      </div>
    )
  }
}

mount(App)
