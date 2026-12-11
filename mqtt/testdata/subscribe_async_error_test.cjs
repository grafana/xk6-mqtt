const mqtt = require("k6/x/mqtt")
const assert = require("k6/x/assert")

// Each subscribeAsync fails in its own goroutine, because paho rejects the
// topic filter. The error events must still be built on the event loop: run
// with -race to catch it when they are not.
const count = 20
var errors = 0

module.exports = () => {
  const client = new mqtt.Client()

  client.on("error", (err) => {
    assert.equal("subscribe", err.method, "Unexpected method")

    if (++errors === count) {
      client.end()
    }
  })

  client.on("connect", () => {
    for (let i = 0; i < count; i++) {
      client.subscribeAsync("invalid/#/filter")
    }
  })

  client.connect(__ENV.MQTT_BROKER_ADDRESS)
}

module.exports.teardown = () => {
  assert.equal(count, errors, "Error handler was not called for every subscribe")
}
