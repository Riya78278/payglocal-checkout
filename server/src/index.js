import { loadConfig } from './config.js'
import { createOrderStore } from './orders.js'
import { createApp } from './app.js'
import { createPayGlocalGateway } from './payglocal/gateway.js'
import { createMockGateway } from './payglocal/mockGateway.js'

let config
try {
  config = loadConfig()
} catch (err) {
  console.error(`\n✖ Server config error: ${err.message}\n`)
  process.exit(1)
}

const gateway =
  config.mode === 'payglocal'
    ? createPayGlocalGateway(config.payglocal, { backendUrl: config.backendUrl })
    : createMockGateway({ backendUrl: config.backendUrl })

const store = createOrderStore(config.dataFile)
const app = createApp({ config, store, gateway })

app.listen(config.port, () => {
  console.log(`ShopCart server on ${config.backendUrl}  (payment mode: ${config.mode})`)
  if (config.mode === 'payglocal') {
    console.log(`PayGlocal API: ${config.payglocal.baseUrl}`)
  } else {
    console.log('Using the MOCK gateway. Set PAYMENT_MODE=payglocal in server/.env for real payments.')
  }
})
