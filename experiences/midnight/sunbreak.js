// The coast in the distance is one continuous sphere. Its rays are fixed in
// world space, including when the camera rolls, or a replay changes lenses.
window.SunbreakLight = function (sky) {
  const T = THREE
  const { clamp } = Pass
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
  let seed = 8831
  const texels = new Uint8Array(256 * 256)
  for (let i = 0; i < texels.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    texels[i] = seed >>> 24
  }
  const noise = new T.DataTexture(texels, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.generateMipmaps = true
  noise.needsUpdate = true
  const sun = new T.Vector3(-0.686, 0.09, -0.728).normalize()
  const air = { value: 0 },
    clock = { value: 0 },
    direction = { value: sun }
  sky.material.dispose()
  sky.material = new T.ShaderMaterial({
    name: 'Sea of morning',
    uniforms: { air, clock, direction, grain: { value: noise } },
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
    varying vec3 ray;
    void main(){
      ray=mat3(modelMatrix)*position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D grain;
    uniform float air,clock;
    uniform vec3 direction;
    varying vec3 ray;
    float n(vec2 p){return texture2D(grain,p/256.).r;}
    float fbm(vec2 p){
      return n(p)*.54+n(p*2.17+38.)*.27+n(p*4.45)*.13+n(p*9.1)*.06;
    }
    float shelf(vec2 p){
      return n(p)*.53+n(p*2.03)*.27+n(p*5.2)*.14+n(p*15.)*.06;
    }
    void main(){
      vec3 r=normalize(ray);
      float h=r.y;
      vec2 d=normalize(r.xz);
      float a=dot(d,direction.xz);
      float e=length(r-direction);
      float dawn=air;
      float warm=smoothstep(-.45,1.,a);
      vec3 zen=mix(vec3(.039,.058,.18),vec3(.084,.285,.52),dawn);
      vec3 high=mix(vec3(.22,.24,.46),vec3(.27,.61,.79),dawn);
      vec3 mid=mix(vec3(.59,.32,.50),mix(vec3(.77,.71,.82),vec3(1.,.58,.44),warm),dawn);
      vec3 edge=mix(vec3(1.,.54,.4),vec3(1.,.82,.55),dawn);
      vec3 sky=mix(high,zen,smoothstep(.27,.83,h));
      sky=mix(mid,sky,smoothstep(.07,.47,h));
      sky=mix(edge,sky,smoothstep(.0,.136,h));
      float glare=exp(-e*5.3);
      vec3 glow=vec3(.99,.51,.1);
      sky+=glow*glare*(.08+dawn*.52);
      // The night side holds a few last stars. The cloud sheet projects
      // onto a real horizon, so it never swims as the player steers.
      if(h>.002){
        vec2 uv=r.xz/(h+.13);
        vec2 p=uv*2.65+vec2(57.+clock*.0045,24.);
        float fray=fbm(p*4.8)*.16;
        float cloud=fbm(p+fray)+fray-.10;
        float lobe=smoothstep(.44,.565,cloud)*smoothstep(.018,.18,h);
        float lit=smoothstep(.43,.557,cloud)*(1.-smoothstep(.51,.62,cloud));
        vec3 front=mix(vec3(.105,.10,.25),mix(vec3(.30,.34,.57),vec3(.95,.51,.42),warm*.7),dawn);
        front+=vec3(.88,.48,.20)*glare;
        front+=vec3(.95,.53,.25)*lit*(.14+.54*dawn)*(.4+warm);
        front+=vec3(.32,.29,.28)*fray;
        sky=mix(sky,front,lobe*.82);
        float wisp=smoothstep(.66,.79,fbm(vec2(uv.x*4.,uv.y*6.)+50.));
        sky+=vec3(.32,.2,.1)*wisp*smoothstep(.03,.20,h);
        vec2 star=uv*39.;
        sky+=smoothstep(.988,1.,n(floor(star)+.5))*(1.-smoothstep(.03,.18,length(fract(star)-.5)))*smoothstep(.14,.38,h)*(1.-dawn);
      }
      float bright=exp(-e*12.);
      sky+=vec3(.93,.54,.23)*bright*dawn;
      sky+=vec3(.48,.21,.11)*exp(-abs(r.y-direction.y)*60.)*glare*dawn;
      // The disc comes up through low haze. Desaturate the hot centre
      // without washing out the entire frame.
      float disc=(1.-smoothstep(.064,.066,e))*dawn;
      sky=mix(sky,mix(vec3(1.,.85,.44),vec3(1.,1.,.97),smoothstep(.0,.084,h)),disc);
      if(h<.145){
        vec2 shore=d*5.+cameraPosition.xz*.00018;
        float ridge=shelf(shore);
        float gap=smoothstep(.115,.50,length(d-direction.xz));
        float peaks=max(0.,ridge-.34)*.33*gap;
        vec3 haze=mix(vec3(.44,.29,.46),vec3(.79,.54,.59),dawn);
        sky=mix(sky,haze+glare*vec3(.4,.17,.08),smoothstep(.0,.005,peaks)*(1.-smoothstep(peaks-.001,peaks+.001,h)));
        float land=max(0.,shelf(shore*1.8+32.)-.47)*.28*gap;
        sky=mix(sky,mix(vec3(.18,.18,.34),vec3(.48,.4,.56),dawn)+glare*glow*.47,smoothstep(.0,.005,land)*(1.-smoothstep(land-.001,land+.001,h)));
      }
      if(h<0.){
        float fall=-h;
        float depth=(cameraPosition.y+257.)/max(fall,.001);
        vec2 sea=cameraPosition.xz+r.xz*depth;
        vec2 waves=vec2(dot(sea,vec2(.73,-.686)),dot(sea,vec2(-.686,-.73)));
        float ripples=n(waves*vec2(.087,.28)+clock*.15)*.37+n(waves*vec2(.032,.095)-clock*.3)*.37+n(waves*vec2(.009,.018)+clock*.16)*.26;
        float scatter=length(d-direction.xz)/(1.+fall*4.);
        float gold=exp(-scatter*7.)*dawn;
        float sparkle=smoothstep(.61,.75,ripples+gold*.11);
        vec3 blue=mix(vec3(.08,.13,.25),vec3(.045,.33,.45),dawn);
        vec3 water=mix(blue,mix(vec3(.4,.3,.45),vec3(.62,.56,.66),dawn),exp(-fall*6.));
        water+=vec3(.42,.49,.52)*(ripples-.49)+sparkle*vec3(.15,.20,.19);
        water+=vec3(1.,.56,.16)*gold*(.60+sparkle*2.05);
        sky=mix(sky,water,smoothstep(0.,.009,fall));
      }
      gl_FragColor=vec4(sky,1.);
    }`,
  })
  // The course owns this single-channel texture and the usual disposal pass.
  sky.material.map = noise
  const deck = new T.MeshBasicMaterial({ map: INK.road, side: T.DoubleSide })
  deck.name = 'Wet coastal asphalt'
  deck.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { air, direction })
    shader.vertexShader =
      'varying vec3 worldRoad; varying float station;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n worldRoad=position; station=uv.y*48.;'
      )
    shader.fragmentShader =
      'uniform float air; uniform vec3 direction; varying vec3 worldRoad; varying float station;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 wet=diffuseColor.rgb;
      vec3 sight=normalize(worldRoad-cameraPosition);
      float facing=dot(normalize(sight.xz),normalize(direction.xz));
      float scatter=pow(max(0.,facing),36.);
      float grain=dot(wet,vec3(.8,2.,.65));
      vec3 base=vec3(.026,.025,.052)+vec3(.36,.36,.43)*grain;
      float sheen=pow(1.-abs(sight.y),2.)*scatter;
      float gleam=.10+1.5*smoothstep(.055,.23,grain);
      vec3 dawn=base+vec3(.99,.385,.097)*sheen*gleam;
      float day=smoothstep(1270.,1350.,station)*air;
      float amber=wet.r+wet.b*.18;
      float aqua=wet.b;
      vec3 night=mix(wet,vec3(aqua*.82,amber*.63+aqua*.35,amber*.94),smoothstep(815.,844.,station));
      diffuseColor.rgb=mix(night,dawn,day);
    `
      )
  }
  const navy = new T.Color('#594d83'),
    shade = new T.Color('#211d3e'),
    amber = new T.Color('#ffc397')
  const keyBase = new T.Color('#ffccb3'),
    cool = new T.Color('#72baff'),
    sunGold = new T.Color('#ffca7c')
  let lights = null
  function reset() {
    if (!lights) return
    const { fog, ambient, keyLight, rim, bounce } = lights
    fog.color.set(INK.fog)
    fog.density = 0.004
    ambient.intensity = 1.7
    keyLight.intensity = 2.17
    keyLight.color.copy(keyBase)
    rim.color.set('#66d7ff')
    rim.position.set(3, 1, -4)
    rim.intensity = 3.4
    bounce.intensity = 1.05
    lights = null
  }
  function frame(s, t, calm, rig) {
    const { fog, ambient, keyLight, rim, bounce } = (lights = rig)
    const sunrise = smooth((s - 1244) / 103)
    const light = smooth((s - 1305) / 90)
    const dark = smooth((s - 816) / 48) * (1 - smooth((s - 1210) / 134))
    air.value = sunrise
    clock.value = calm ? 0 : t
    sun
      .set(
        -0.663,
        -0.085 + 0.184 * smooth((s - 1222) / 173) + 0.066 * smooth((s - 1460) / 2700),
        -0.749
      )
      .normalize()
    fog.color.copy(navy).lerp(shade, dark).lerp(amber, sunrise)
    fog.density = 0.0037 + 0.0012 * dark - 0.00083 * sunrise
    ambient.intensity = 1.37 - 0.66 * dark + 0.74 * light
    keyLight.color.copy(cool).lerp(keyBase, light)
    keyLight.intensity = 1.53 - 0.52 * dark + 0.36 * light
    rim.position.set(3 - 9 * light, 1 + 2.32 * light, -5)
    rim.color.copy(cool).lerp(sunGold, sunrise)
    rim.intensity = 2.9 + light * 1.9
    bounce.intensity = 0.86 - 0.41 * light
    return sunrise
  }
  return { deck, frame, reset }
}
