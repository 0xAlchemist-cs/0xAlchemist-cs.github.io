attribute vec3 vertex, normal;
attribute vec3 finish;
uniform vec4 camera, lens, harbor;
varying float distanceToEye;
uniform vec2 frame;
uniform float focal, time;
varying vec2 uv;
varying vec3 position, facing, surface;

void main(){
  distanceToEye=0.;
  position=vertex;
  facing=normal;
  surface=finish;
  uv=vec2(vertex.x,-vertex.y)*.5+.5;
  if(finish.x<0.){
    gl_Position=vec4(vertex.xy,0.,1.);
    return;
  }
  vec3 point=vec3(vertex.x,vertex.y-471.,vertex.z)/1024.-vec3(0.,lens.xy);
  if(finish.x>=40.){
    vec3 chart=vertex/770.;
    point=vec3((harbor.x-chart.x)*harbor.z,(chart.y-harbor.y)*harbor.z-harbor.w,chart.z*harbor.z)-vec3(0.,lens.xy);
    facing.x=-normal.x;
  }
  if(vertical==0.){
    if(finish.x>=50.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 sun=sunVector();
    vec2 shadow=groundUV(point.xy-point.z*sun.xy/sun.z,finish.x>39.5);
    gl_Position=vec4(shadow*2.-1.,-vertex.z/175.,1.);
    return;
  }
  if(finish.x<40.){
    // Small heave, pitch and roll around the waterline. Pin submerged
    // vertices to the surface so waves never open a gap under the hull.
    vec3 p=point+vec3(0.,lens.xy);
    float pitch=.006*sin(time*.91);
    float roll=.012*sin(time*.71+.6);
    vec3 drift=vec3(-roll*p.z,-pitch*p.z,.0019*sin(time*1.34)+pitch*p.y+roll*p.x);
    point+=drift*smoothstep(0.,.011,p.z);
  }
  point.z=(point.z+lens.y)*vertical-lens.y;
  vec2 right=vec2(cos(camera.z),sin(camera.z));
  float back=dot(point.xy,vec2(-right.y,right.x));
  float depth=camera.y*focal-back*cos(camera.w)-point.z*sin(camera.w);
  distanceToEye=depth;
  vec2 local=vec2(dot(point.xy,right),back*sin(camera.w)-point.z*cos(camera.w));
  vec2 screen=local*focal+lens.zw*depth;
  gl_Position=vec4(screen*vec2(2.,-2.)/frame,depth-.05,depth);
}