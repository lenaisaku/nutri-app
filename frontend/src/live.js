import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'


let connection = null
let subscribers = 0
let stopTimer = null

function get() {
  connection ??= new HubConnectionBuilder()
    .withUrl('/hubs/live')
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build()
  return connection
}

function start(c) {
  if (c.state === HubConnectionState.Disconnected) c.start().catch(() => {})
}

export function subscribeLive(event, handler) {
  const c = get()
  clearTimeout(stopTimer)
  subscribers++
  c.on(event, handler)
  start(c)

  return () => {
    c.off(event, handler)
    subscribers--
    if (subscribers === 0) {
      stopTimer = setTimeout(async () => {
        await c.stop()
        if (subscribers > 0) start(c)   
      }, 500)
    }
  }
}
