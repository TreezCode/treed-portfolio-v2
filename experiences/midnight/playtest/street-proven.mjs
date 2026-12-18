// Local preview only. Visitors still need a valid private invitation on the home network.
// Save data and the seeder are excluded from the hosted site and live referee.
import { bundleMidnight } from '../bundle.mjs'
import { hostRaces } from '../live-server.mjs'
import { velt } from './street-garage.mjs'

const samples = [false, true].map((guest) => JSON.stringify({ version: 6, profile: velt(guest) }))
const seed = `<script>
try{
const key='treehouse:midnight:drivers:v1:'
if(!Object.keys(localStorage).some(k=>k.startsWith(key))){
 const drivers=${JSON.stringify(samples)}
 if(location.pathname!=='/')drivers.reverse()
 drivers.forEach((d,i)=>localStorage.setItem(key+i,d))
}
}catch{}
</script>`
const game = await bundleMidnight({ offline: true, music: 'linked' })
const host = await hostRaces({ html: game.replace('</head>', () => seed + '</head>') })
console.log('Street Proven sample garage http://127.0.0.1:4351/#live')
console.log(
  host.base.includes('127.0.0.1')
    ? 'No home network found. Test on this computer.'
    : 'Invite a second device on your home network with the room QR.'
)
