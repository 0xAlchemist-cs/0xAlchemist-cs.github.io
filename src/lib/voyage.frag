uniform sampler2D shadows;
varying vec2 uv;
uniform sampler2D ocean,noiseMap,strait;
uniform float time;
uniform vec4 camera; // progress, range, azimuth, elevation
uniform sampler2D reflection;
uniform vec2 frame, viewport;
// Blend overlapping edges instead of reflecting the sea into symmetrical ripples.
vec3 swell(vec2 p,float start){
  vec2 tile=fract(p)*vec2(.25,.78);
  vec2 edge=smoothstep(vec2(0.),vec2(.06,.21),tile);
  vec2 a=vec2(start,.005)+tile;
  vec2 b=a+vec2(.25,.78);
  vec3 top=mix(texture2D(ocean,vec2(b.x,a.y)).rgb,texture2D(ocean,a).rgb,edge.x);
  vec3 bottom=mix(texture2D(ocean,b).rgb,texture2D(ocean,vec2(a.x,b.y)).rgb,edge.x);
  return mix(bottom,top,edge.y);
}
float mirror(float value) {
  return 1.0-abs(mod(value,2.)-1.);
}
// Phase and texture coordinates live in the ship's water plane, not on the
// screen. Keep the crest, wash and reflected image moving at different scales.
vec3 seaSurface(vec2 p,vec2 plane,float reach,vec3 sky,float low,float azimuth,float altitude) {
  float y=p.y+.46, d=abs(p.x);
  vec2 current=p-vec2(0.,time*.031);
  float detail=1.-smoothstep(1.4,7.,reach);
  vec2 swells=vec2(
    texture2D(noiseMap,current*vec2(.097,.154)+time*.004).r,
    texture2D(noiseMap,current.yx*vec2(.21,.128)-time*.003).r)-.5;
  // Intersect the view ray with three travelling wave trains. Long
  // swells displace the sample; the same derivatives steer reflections.
  float lift=detail*smoothstep(.035,.23,-altitude);
  vec2 across=vec2(cos(azimuth+sunBearing),sin(azimuth+sunBearing));
  vec2 toward=vec2(-across.y,across.x);
  vec3 kx=vec3(31.,-57.,128.), ky=vec3(46.,79.,56.);
  vec3 phase=kx*current.x+ky*current.y-vec3(1.43,1.88,2.24)*time+swells.xyx*.57;
  vec3 amplitude=vec3(.00146,.00069,.00029)*lift;
  float elevation=dot(amplitude,sin(phase));
  vec2 offset=toward*(elevation/max(.103,tan(-altitude)));
  phase+=kx*offset.x+ky*offset.y;
  vec3 gradient=amplitude*cos(phase);
  vec2 normalXY=-vec2(dot(kx,gradient),dot(ky,gradient));
  float brightFace=dot(normalXY,sunVector().xy);
  // Cross-swell moves more slowly than the capillary waves. Surface
  // colour and normal samples move together in water coordinates.
  vec2 surfaceUV=current+offset+swells*.003+normalXY*.004;
  vec2 tile=vec2(surfaceUV.x*1.37+.54,(surfaceUV.y+surfaceUV.x*.24)*1.24);
  vec3 deep=mix(swell(tile,.006),swell(tile,.68),smoothstep(-.22,.22,p.x));
  vec2 wind=mat2(.91,-.41,.41,.91)*surfaceUV;
  float grain=texture2D(noiseMap,wind*vec2(.63,2.03)+vec2(0.,time*.012)).r-.5;
  float crossWind=texture2D(noiseMap,wind.yx*vec2(.83,.53)-time*.009).r-.5;
  // The footprint of a grazing ray grows rapidly toward the horizon.
  // Let long ripples survive after the fine glints become subpixel.
  float resolution=smoothstep(.014,.29,-altitude)*detail;
  float rollers=texture2D(noiseMap,wind*vec2(.062,.54)-vec2(0.,time*.004)).r-.5;
  vec2 slope=swells*.053+vec2(crossWind,grain)*vec2(.145,.179)*resolution;
  slope+=vec2(dot(normalXY,across),dot(normalXY,toward))*.53;
  slope.y+=rollers*.057*detail;
  float chop=(deep.g-.145)*1.91+grain*.19*resolution+swells.y*.16;
  vec3 color=deep*vec3(.65,1.12,1.13)+vec3(.003,.028,.031)*swells.x;
  color=mix(vec3(.033,.123,.166),color,.16+.84*resolution);
  float gold=smoothstep(1.6,3.2,camera.x)+.58*(1.-smoothstep(0.,.65,camera.x));
  // Reflect the sky across the water plane, not the dark photographic
  // sea below its horizon. Keep the sun path aligned during the orbit.
  float incidence=-sin(altitude);
  float fresnel=pow(1.-clamp(incidence+slope.y,0.,1.),3.);
  vec2 err=vec2(sin(azimuth)*.5,(-altitude-sunAltitude)*.5)-slope;
  float spec=dot(err,err);
  float band=exp(-4.8*abs(azimuth));
  vec3 tint=mix(vec3(.77,.91,1.),vec3(1.,.72,.38),gold);
  float sparkle=smoothstep(.17,.64,chop+grain*.26)*resolution;
  color+=mix(vec3(.51,.82,.98),vec3(1.,.73,.36),gold*low)*sparkle*(.19+.49*band);
  if(low>0.){
    vec2 reflectUV=vec2(mirror(.67+.224*azimuth+slope.x*.39),.637+min(.0,altitude+slope.y*2.)*.81);
    vec3 clouds=texture2D(strait,reflectUV).rgb;
    clouds=mix(clouds*vec3(.52,.70,.89)+vec3(.025,.078,.15)*(1.-clouds.r),clouds,gold);
    vec3 reflectedSky=mix(clouds,sky,.19);
    float horizon=smoothstep(.0,.245,incidence);
    color=mix(color,color*vec3(1.,.87,.68),gold*low);
    color=mix(color,reflectedSky,low*mix(.83,.085+.48*fresnel,horizon));
    color*=.95+(.54*chop+.10*crossWind)*resolution+.18*rollers*detail;
    color=mix(color,sky,.35*exp(-incidence*38.));
    color+=gold*low*tint*(.056*band+exp(-67.*spec)*.19+exp(-592.*spec)*.81)*smoothstep(-.1,.5,cos(azimuth));
  }
  if(camera.w<.86){
    vec2 warp=vec2(swells.x*.009+grain*.004+slope.x*.042,chop*.05+slope.y*.315);
    vec2 st=vec2(.5+plane.x/frame.x,.5-plane.y)+warp*detail;
    vec2 blur=vec2(.0016,.0045);
    vec4 ship=.5*texture2D(reflection,st)+.25*(texture2D(reflection,st+blur)+texture2D(reflection,st-blur));
    float weight=(1.-smoothstep(.16,.86,camera.w))*(.52+.32*fresnel);
    color=color*(1.-weight*ship.a)+weight*ship.rgb*vec3(.75,.86,.98);
  }

  // Shadowed troughs separate crests even outside the specular path.
  color*=1.+clamp(brightFace*1.36+elevation*55.,-.29,.32);
  color+=vec3(.047,.126,.135)*smoothstep(.0009,.0023,elevation)*(.5+grain);
  float beam=.061*sqrt(smoothstep(.040,.159,y));
  float shade=(1.-smoothstep(beam,beam+.04,d))*smoothstep(.034,.085,y)*(1.-smoothstep(.841,.905,y));
  color*=1.-.62*shade;
  if(y>.026 && y<2.45 && d<.52){
    vec2 flow=vec2(p.x+swells.x*.008,y-time*.058);
    float curl=texture2D(noiseMap,flow*vec2(.23,.35)).r;
    float bubbles=texture2D(noiseMap,(flow+swells*.012)*vec2(.85,1.8)).r;
    float froth=texture2D(noiseMap,(flow+vec2(swells.y,curl)*.007)*vec2(2.1,2.65)).r;
    float fleck=.084+.43*curl+.34*bubbles+.29*froth;
    float foam=0.;
    if(y<1.05 && d<.235){
      // Sample only water outside the photographed hull. Two staggered
      // samples flow aft without ever folding the stern back into its wake.
      float phase=fract(time*.42+sin(p.x*26.+y*4.)*.12);
      vec2 st=vec2(.5+(p.x+swells.x*.005)/1.5,y);
      float drift=.044*smoothstep(.069,.092,d);
      float first=texture2D(ocean,st+vec2(0.,(.5-phase)*drift)).g;
      float second=texture2D(ocean,st+vec2(0.,(.5-fract(phase+.5))*drift)).g;
      float outside=max(smoothstep(beam+.006,beam+.012,d),smoothstep(.86,.88,y));
      float photo=mix(first,second,abs(phase*2.-1.));
      foam=smoothstep(.21,.88,photo)*outside*(1.-smoothstep(.96,1.05,y))*(1.-smoothstep(.14,.235,d));
    }
    float tip=abs(d-beam-.004-swells.y*.009+offset.x*.6);
    float lip=exp(-abs(d-beam-.008-swells.y*.008)*110.)*smoothstep(.037,.06,y)*(1.-smoothstep(.08,.24,y));
    color*=1.-.34*lip;
    foam+=lip*(.2+.8*froth);
    float crest=1.-smoothstep(.002,.012+.026*curl,tip);
    foam+=crest*(.35+fleck)*smoothstep(.032,.05,y)*(1.-smoothstep(.086,.32,y));
    float fuse=smoothstep(.06,.22,y)*(1.-smoothstep(.82,1.16,y));
    foam+=fuse*smoothstep(.39,.89,fleck)*(1.-smoothstep(.002,.011+.011*bubbles,abs(d-.064)));
    color+=vec3(.038,.21,.23)*fuse*(1.-smoothstep(.064,.113,d));
    float wakeY=max(0.,y-.14);
    float ridge=abs(d-(.061+.181*wakeY+swells.x*.016));
    float fan=exp(-1.77*wakeY)*smoothstep(.1,.2,y);
    float crests=.5+.5*cos(270.*ridge+curl*5.-time*1.3);
    foam+=fan*fleck*fleck*(.69+.51*crests)*(1.-smoothstep(.0,.012+.027*wakeY,ridge));
    color+=vec3(.047,.121,.142)*fan*crests*exp(-ridge*19.);
    float wash=smoothstep(.836,.937,y)*exp(-2.85*max(0.,y-.9));
    float wake=wash*(1.-smoothstep(.003,.062+.058*curl+.069*max(y-.87,0.),d));
    color+=vec3(.026,.30,.32)*(wake+.22*shade);
    float jets=abs(d-.022-swells.x*.023);
    foam+=wake*(.22*fleck+.51*fleck*fleck+.27*exp(-jets*92.));
    vec3 whitewater=mix(vec3(.74,.93,1.),vec3(1.,.91,.75),low*smoothstep(1.6,3.2,camera.x));
    color=mix(color,whitewater,min(.98,foam/(1.+.34*foam)*(.66+.34*bubbles+.42*froth)));
  }
  return color;
}
// All coordinates are relative to the same tracked point. The local plate spans
// a few kilometres; the cloud deck obscures it before the orbital scale resolves.
uniform sampler2D port;
uniform sampler2D earth;


uniform float radius, longitude;
float mist(vec2 p) {
  float sum=0.;
  for(int i=0;i<5;i++){
    sum+=texture2D(noiseMap,p/256.).r*pow(.52,float(i));
    p=mat2(1.6,1.2,-1.2,1.6)*p;
  }
  return sum;
}
float ring(vec2 p, float r, float px){
  return 1.-smoothstep(.5*px,1.6*px,abs(length(p)-r));
}
vec3 orbit(vec2 plane) {
  vec2 xy=vec2(plane.x,-plane.y)/radius;
  float r=length(xy);
  vec3 night=vec3(.004,.018,.046);
  if(r>1.){
    float stars=texture2D(noiseMap,floor(plane*180.)/256.).r;
    return night+vec3(.17,.45,.78)*exp(-48.*(r-1.))+.32*smoothstep(.973,1.,stars);
  }
  float z=sqrt(1.-r*r);
  // Orthographic projection centred on Jakarta, 106.85 E, 6.1 S.
  float lat=asin(clamp(.9943*xy.y-.1063*z,-1.,1.));
  float lon=longitude+atan(xy.x,.9943*z+.1063*xy.y);
  vec2 st=vec2(fract(.5+lon/6.283185),.5-lat/3.141593);
  vec3 terrain=texture2D(earth,st).rgb;
  float light=smoothstep(-.28,.78,dot(vec3(xy,z),normalize(vec3(-.72,.66,.45))));
  vec3 day=terrain*vec3(.85,1.08,1.24)+vec3(.012,.045,.079);
  // Continuous across the date line as the far side comes into view.
  vec2 cloudUV=st*vec2(106.,56.)+vec2(time*.003,0.);
  float coverage=mist(cloudUV);
  if(st.x>.955)coverage=mix(coverage,mist(cloudUV-vec2(106.,0.)),smoothstep(.955,1.,st.x));
  float clouds=smoothstep(1.045,1.67,coverage);
  float glint=pow(max(0.,dot(vec3(xy,z),normalize(vec3(-.38,.39,1.)))),36.);
  day+=vec3(.42,.43,.37)*glint*smoothstep(.025,.21,terrain.b-terrain.r);
  day=mix(day,vec3(.87,.92,.96),clouds*.78);
  vec3 color=day*(.15+.85*light);
  float edge=pow(1.-z,3.);
  color+=vec3(.17,.46,.96)*(.15+light)*edge;
  float urban=smoothstep(.79,.99,texture2D(noiseMap,st*19.).r)*smoothstep(.98,1.48,mist(st*108.));
  float land=smoothstep(-.03,.04,terrain.r-terrain.b);
  color+=vec3(1.,.58,.16)*urban*land*(1.-clouds)*.8;
  return color+vec3(.017,.057,.11)*light;
}
varying float distanceToEye;
uniform vec4 harbor;


uniform vec4 lens; // aim along deck, height, off-axis framing x/y
uniform float focal;
uniform sampler2D crates;
varying vec3 position, facing, surface;

vec3 steel(){
  float m=surface.x;
  vec2 st=surface.yz;
  vec3 normal=normalize(facing);
  float golden=1.-smoothstep(.17,.75,camera.w);
  // The sun stays in world space as we round the bow.
  vec3 sun=sunVector();
  vec3 eye=vec3(-sin(camera.z)*cos(camera.w),cos(camera.z)*cos(camera.w),sin(camera.w));
  float grazing=1.-clamp(dot(normal,eye),0.,1.);
  float diffuse=max(0.,dot(normal,sun));
  if(m>39.5){
    float kind=floor(m+.5);
    vec2 grid=position.xy;
    float z=position.z;
    vec2 wall=vec2(dot(grid,abs(normal.yx)),z);
    vec3 base=vec3(.083,.21,.32);
    float light=0.;
    if(kind==41.)base=vec3(.89,.35,.094);
    if(kind==42.)base=vec3(.09,.116,.14);
    if(kind==43.)base=vec3(.85,.79,.66);
    if(kind==44.)light=1.;
    if(kind==45.){
      base=vec3(.78,.81,.83)*(.84+.16*smoothstep(.02,.16,fract(z*.46)));
      if(st.y<.06)base*=.44;
    }
    if(kind==46. || kind==47.){
      vec2 axis=kind==47.?grid:wall-vec2(0.,2.35);
      vec2 cell=axis/(kind==47.?vec2(1.48,4.5):vec2(abs(normal.y)>.5?4.5:1.48,1.17));
      vec2 edge=fract(cell);
      float code=floor(15.99*texture2D(noiseMap,(floor(cell)+floor(grid*abs(normal.xy))+.5)/256.).r);
      vec2 tile=vec2(mod(code,2.),min(7.,floor(.5*code)));
      base=texture2D(crates,(tile+.045+.91*edge)/vec2(2.,8.)).rgb;
      base*=.52+.48*smoothstep(0.,.11,min(edge.x,edge.y));
    }
    if(kind==54.){
      // Ribbed metal cladding with shutter doors and clerestory windows.
      float bay=fract((wall.x+1.5)/7.);
      base=vec3(.42,.51,.55)*(.74+.26*fract(wall.x*1.3));
      if(bay>.15 && bay<.84 && z<5.8)base=vec3(.066,.117,.15)*(.74+.26*fract(z*2.5));
      if(z>6.2 && z<7.24 && bay>.09){base=vec3(.08,.16,.19);light=.65;}
      if(bay<.07)base*=.5;
    }
    if(kind==55.){
      base=mix(vec3(.043,.126,.15),vec3(.75,.45,.21),.48*grazing);
      if(fract(wall.x*.88)<.21)base=vec3(.32,.36,.38);
    }
    if(kind==48.){
      float floorLine=fract(z*.88);
      vec2 id=floor(wall*vec2(.63,.88));
      float pane=step(.38,floorLine)*step(.26,fract(wall.x*.63));
      float facade=texture2D(noiseMap,(floor(grid/22.)+.5)/256.).r;
      base=mix(mix(vec3(.17,.24,.28),vec3(.43,.43,.44),facade),vec3(.06,.12,.18),pane);
      base+=vec3(.19,.098,.042)*pane*golden*grazing;
      base*=.69+.31*smoothstep(.01,.4,floorLine);
      light=pane*smoothstep(.72,.96,texture2D(noiseMap,(id+.5)/256.).r);
    }
    if(kind==49.){
      base=vec3(.48,.56,.58)*(.71+.29*fract(grid.y*1.65));
      base+=.17*step(.78,fract(grid.y*.12));
      base*=.8+.2*smoothstep(.01,.08,fract(grid.x*.105));
    }
    if(kind==50.){
      float seams=smoothstep(.01,.12,fract(wall.x*.22));
      base=mix(vec3(.053,.091,.096),vec3(.36,.34,.29),smoothstep(.44,1.42,z))*(.53+.47*seams);
    }
    if(kind==51.){
      // The aerial texture is confined to the elevated yard surface.
      vec3 textureColor=texture2D(port,grid/770.).rgb;
      base=mix(vec3(.38,.37,.345),textureColor,.24);
      base+=.017*step(.86,fract(grid.x*.83));
      if(grid.x<469.&&grid.x>=357.&&grid.y>=259.&&grid.y<=511.){
        float x=grid.x-357.;
        float road=min(abs(x-15.),abs(mod(grid.y-265.,80.)-1.));
        if(x<15.){
          float rail=min(abs(x-3.),abs(x-12.));
          base*=.86+.14*fract(grid.y*.25);
          if(rail<.32)base=vec3(.13,.15,.16);
          if(rail<.09)base=vec3(.67,.68,.62);
        }
        if(road<3.5)base=vec3(.24,.25,.255)+.44*step(3.18,road);
        if(road<.18)base=vec3(.92,.63,.18);
      }
    }
    if(kind==52.)base=mix(vec3(.14,.11,.08),vec3(.98,.67,.21),step(.45,fract((grid.x+grid.y)*.4)));
    if(kind==53.){
      float canopy=texture2D(noiseMap,grid*.036).r;
      base=mix(vec3(.046,.117,.119),vec3(.22,.32,.23),canopy);
    }
    float contact=kind<50.||kind>53. ? .67+.33*smoothstep(2.35,5.,z) : 1.;
    vec3 lit=contact*base*(vec3(.49,.57,.68)+diffuse*vec3(1.07,.76,.46));
    if(kind==51. || kind==52.){
      vec2 point=vec2(harbor.x-grid.x/770.,grid.y/770.-harbor.y)*harbor.z;
      lit*=1.-.46*texture2D(shadows,groundUV(point,true),.5).r;
    }
    float air=1.-exp(-max(0.,distanceToEye-1.4)*(.051+.061*golden));
    vec3 haze=mix(vec3(.21,.38,.50),vec3(.77,.47,.315),golden);
    lit=mix(lit,haze,air);
    return lit+vec3(1.,.71,.32)*light*(.16+.64*golden)*(1.-air*.72);
  }
  vec2 projected=(position.xy-vec2(0.,471.)-position.z*sun.xy/sun.z)/1024.;
  float occluder=175.*texture2D(shadows,groundUV(projected,false),-5.).g;
  float light=1.-smoothstep(1.75,5.5,occluder-position.z);
  diffuse*=light;
  vec3 paint;
  float streak=texture2D(noiseMap,vec2(position.y*.22,position.z*.018)/256.).r;
  if(m<.5){
    paint=texture2D(ocean,vec2(.5+position.x/1536.,position.y/1024.)).rgb;
    // Sun-bleached ribs and darker recessed joints on the container roofs.
    if(position.z>50.){
      float rib=sin(position.y*4.2);
      paint*=.91+.12*light+.042*rib;
      paint=mix(vec3(dot(paint,vec3(.22,.66,.12))),paint,1.18);
    }
  }else if(m<1.5){
    vec2 steelUV=vec2(position.y+abs(position.x)*.26,position.z);
    float scale=texture2D(noiseMap,steelUV*vec2(.014,.026)).r;
    float wet=1.-smoothstep(4.,14.,position.z+2.*scale);
    float patina=texture2D(noiseMap,steelUV*vec2(.003,.0007)).r;
    float drip=pow(streak,4.)*smoothstep(.32,.79,patina);
    vec2 plate=fract(steelUV/vec2(32.,7.7));
    float weld=smoothstep(.948,1.,plate.y)+smoothstep(.983,1.,plate.x);
    paint=vec3(.074,.127,.163)*(.75+.31*patina+.35*scale-.31*wet);
    paint+=vec3(.25,.088,.021)*drip+.026*weld;
    // A broken ribbon of cool reflected water below the gunwale.
    float ripple=texture2D(noiseMap,vec2(steelUV.x*.04-time*.33,steelUV.y*.66)/32.).r;
    paint+=vec3(.046,.115,.135)*(.42+grazing)*wet*ripple;
    paint*=1.-.32*smoothstep(29.,34.,position.z);
    float scaleMark=abs(abs(position.y-453.)-369.);
    if(scaleMark<1.25 && position.z<20. && fract(position.z*.4)<.38)paint=vec3(.9,.83,.68);
    float hawse=length((vec2(position.y,position.z)-vec2(71.,30.))*vec2(.76,1.));
    paint*=.16+.84*smoothstep(2.1,3.8,hawse);
  }else if(m<2.5)paint=vec3(.61,.138,.048)*(.45+.47*streak)*smoothstep(-2.,5.,position.z);
  else if(m<3.5){
    paint=vec3(.89,.925,.89)*(.86+.14*streak);
    paint*=1.-.26*smoothstep(.72,1.,fract((position.z-47.)/9.))*(1.-smoothstep(108.,114.,position.z));
  }else if(m<4.5){
    paint=mix(vec3(.02,.065,.085),vec3(.27,.49,.59),grazing*.67+st.y*.26);
    paint+=golden*vec3(.63,.31,.092)*pow(streak,7.);
  }else if(m<5.5)paint=vec3(.08,.1,.12);
  else if(m<6.5)paint=vec3(.99,.22,.037);
  else if(m<7.5)return vec3(1.,.84,.46);
  else{
    float id=mod(floor(m+.5)-8.,16.);
    vec2 tile=vec2(mod(id,2.),floor(id*.5));
    vec2 panelUV=st*.96+.02;
    if(abs(normal.y)>.5)panelUV.x=.3+.32*st.x;
    paint=texture2D(crates,(tile+panelUV)/vec2(2.,8.)).rgb;
    // The top row's visible walls take their paint from the deck plan.
    if(m>23.5){
      vec2 centre=position.xy-normal.xy*vec2(4.72,17.);
      centre-=abs(normal.yx)*(st.x-.5)*vec2(9.45,35.);
      vec3 tint=texture2D(ocean,vec2(.5+centre.x/1536.,centre.y/1024.)).rgb;
      paint=mix(paint,tint*(.52+dot(paint,vec3(.38,.51,.26))),.77);
    }
    if(abs(normal.y)>.5){
      float rail=abs(fract(st.x*4.)-.5);
      paint+=.16*(1.-smoothstep(.03,.09,rail));
      paint*=.72+.28*smoothstep(.012,.05,abs(st.x-.5));
    }
    paint*=.64+.36*smoothstep(0.,.12,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    paint*=.61+.39*smoothstep(35.,82.,position.z);
    float grooves=sin(137.*st.x);
    paint*=1.+.07*grooves*(1.-smoothstep(.25,.92,distanceToEye));
    paint=mix(vec3(dot(paint,vec3(.212,.715,.073))),paint,1.23);
  }
  vec3 lit=paint*(vec3(.625,.738,.833)+diffuse*vec3(.68,.58,.41));
  float spec=pow(max(0.,dot(normal,normalize(sun+eye))),27.);
  lit+=vec3(.25,.17,.092)*spec*light*(.53+.47*streak);
  lit+=vec3(.052,.084,.093)*grazing*grazing;
  lit+=golden*(vec3(.98,.47,.1)*diffuse*.14+vec3(.098,.049,.018)*smoothstep(60.,125.,position.z));
  float warm=golden*smoothstep(1.6,3.2,camera.x);
  float rim=pow(grazing,4.);
  lit+=vec3(.285,.155,.064)*warm*rim*light*smoothstep(28.,65.,position.z);
  return lit*mix(vec3(1.),vec3(1.,.85,.74),warm);
}

// Intersect each camera ray with the sea, using the same basis and focal
// length as the deck projection. Keep the horizon at the vanishing line.
vec3 approach(vec2 plane){
  float s=camera.x;
  vec2 ray=plane-lens.zw;
  float sn=sin(camera.w), cs=cos(camera.w);
  float down=focal*sn+ray.y*cs;
  float sunset=1.-smoothstep(.14,.62,camera.w);
  float arrivalLight=smoothstep(1.6,3.2,s)+.44*(1.-smoothstep(0.,.65,s));
  // Unproject the view ray. Both the solar disc and its specular path are
  // locked to the same compass bearing as the light on the ship and cranes.
  float forward=focal*cs-ray.y*sn;
  float bearing=camera.z+atan(ray.x,forward);
  float altitude=atan(-down,length(vec2(ray.x,forward)));
  float delta=bearing-sunBearing+(camera.z<.5?6.2831853:0.);
  float u=mirror(.67+.224*delta);
  float v=.637-altitude*(.152/sunAltitude)/(1.+max(0.,-altitude)*1.75);
  vec2 pano=vec2(u,v);
  float glint=texture2D(noiseMap,vec2(u*67.,v*379.-time*4.)/256.).r-.5;
  pano.x+=glint*.013*smoothstep(0.,.13,-altitude);
  vec3 distanceColor=texture2D(strait,pano).rgb;
  distanceColor=mix(distanceColor,vec3(.535,.381,.29),.25*exp(-abs(altitude)*11.));
  vec3 dawn=distanceColor*vec3(.62,.78,.98)+vec3(.028,.103,.18)*(1.-distanceColor.r);
  distanceColor=mix(dawn,distanceColor,arrivalLight);
  if(down<.002)return distanceColor;

  vec2 right=vec2(cos(camera.z),sin(camera.z));
  float k=(camera.y*focal*sn+lens.y)/down;
  vec2 p=right*ray.x*k+vec2(-right.y,right.x)*(camera.y*focal*cs+(ray.y*sn-focal*cs)*k)+vec2(0.,lens.x);
  vec3 color=seaSurface(p,plane,k,distanceColor,sunset,delta,altitude);
  // The silhouette of the physical cranes falls over the apron and water.
  bool yard=p.x<-.83;
  vec2 shore=vec2(p.x,mod(p.y+harbor.w+harbor.z*.5,harbor.z)-harbor.z*.5);
  vec2 st=groundUV(yard?shore:p,yard);
  if(st.x>(yard?.5:0.) && st.x<(yard?1.:.5) && st.y>0. && st.y<1.){
    vec2 distortion=vec2(glint*.003,glint*.011)*(yard?.11:1.);
    float shade=texture2D(shadows,st+distortion,1.7).r;
    color*=1.-shade*vec3(.29,.24,.18);
  }
  float intro=1.-smoothstep(0.,1.,s);
  float sunlight=exp(-2.1*length(vec2(sin(delta),altitude+sunAltitude)));
  color=mix(color,color*vec3(.81,.92,.98)+vec3(.36,.26,.15)*sunlight*(.2+color.g),intro);
  float chart=smoothstep(1.85,2.8,s)*(1.-smoothstep(3.,3.62,s));
  if(chart>0.){
    vec2 grid=abs(fract((p+vec2(0.,harbor.w))*.59+.5)-.5);
    float mesh=1.-smoothstep(.001,.006,min(grid.x,grid.y));
    color+=vec3(.22,.66,.95)*chart*mesh*.36;
  }
  float distanceToRoute=abs(p.x);
  float trace=(1.-smoothstep(.001,.005,distanceToRoute))*step(.38,fract((p.y+harbor.w)*6.5))*smoothstep(.44,.54,p.y);
  color+=vec3(.32,.76,1.)*smoothstep(.26,.68,camera.w)*(trace*.52+ring(p,.54,.003)*chart*.55)*smoothstep(1.3,2.2,s);
  color+=vec3(.013,.058,.064)*smoothstep(3.7,5.2,s);
  return mix(distanceColor,color,smoothstep(0.,.018,down));
}

void main(){
  if(vertical==0.){ gl_FragColor=vec4(1.,position.z/175.,0.,1.); return; }
  float s=camera.x;
  vec2 plane=(uv-.5)*frame;
  vec3 color;
  if(surface.x>=0.){
    color=steel();
    if(s<=4.63){
      gl_FragColor=vec4(color,1.);
      return;
    }
    plane=(gl_FragCoord.xy/viewport-.5)*frame*vec2(1.,-1.);
  }else if(s>=5.82){
    color=orbit(plane);
  }else{
    color=approach(plane);
    if(s>5.05)color=mix(color,orbit(plane),smoothstep(5.05,5.82,s));
  }
  if(s>4.63 && s<6.02){
    float altitude=smoothstep(4.63,5.46,s)*(1.-smoothstep(5.46,6.02,s));
    vec2 sky=plane*exp((s-5.)*2.1)*4.+vec2(27.+time*.012,18.);
    float n=mist(sky);
    float depth=smoothstep(.48,1.,altitude);
    float density=1.-smoothstep(.89,1.58,n);
    color=mix(color,vec3(.63,.76,.87)*(.46+.42*n),altitude*mix(1.-density,1.,depth));
  }
  gl_FragColor=vec4(color,1.);
}
