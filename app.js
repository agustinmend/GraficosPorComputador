const vertexShaderSource = `
    attribute vec2 a_position;
    void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
    }
`;

const fragmentShaderSource = `
    precision highp float;

    uniform vec2 u_resolution;
    uniform float u_time;
    
    uniform float u_nutrients;
    uniform float u_zoom;
    uniform float u_toxic;
    uniform float u_speed;

    float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
    }

    vec3 palette(float t) {
        vec3 a = vec3(0.5, 0.5, 0.5);
        vec3 b = vec3(0.5, 0.5, 0.5);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.0, 0.33, 0.67) + u_toxic * 0.5;
        return a + b * cos(6.28318 * (c * t + d));
    }

    vec3 drawBacteria(vec2 uv, vec2 id) {
        
        float n = hash(id);
        
        vec2 offset = vec2(sin(u_time*u_speed*0.5 + n*10.0), cos(u_time*u_speed*0.4 + n*20.0)) * 0.4;
        
        vec2 z = (uv - offset) * 2.5; 

        float pulse = sin(u_time * u_speed + n * 6.28) * 0.1;
        vec2 c = vec2(u_nutrients, 0.36) + vec2(pulse, pulse);

        float minDist = 100.0;
        
        for(float i = 0.0; i < 16.0; i++) {
            float x = (z.x * z.x - z.y * z.y) + c.x;
            float y = (2.0 * z.x * z.y) + c.y;
            z = vec2(x, y);

            float d = length(z);
            if (d < minDist) minDist = d;
            if(dot(z,z) > 4.0) break;
        }

        float intensity = 0.3 / (minDist + 0.05);
        vec3 col = palette(intensity + u_time * 0.2 + n);
        col *= smoothstep(0.0, 1.0, intensity);
        
        return col;
    }

    void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y;
        
        vec2 scaledUV = uv * u_zoom;
        vec2 gv = fract(scaledUV) - 0.5; // Coordenada local
        vec2 id = floor(scaledUV);       // ID de celda base

        vec3 totalColor = vec3(0.0);
        
        for(float y = -1.0; y <= 1.0; y++) {
            for(float x = -1.0; x <= 1.0; x++) {
                
                vec2 neighborOffset = vec2(x, y);
                
                vec2 neighborID = id + neighborOffset;
                
                vec2 neighborGV = gv - neighborOffset;
                
                totalColor += drawBacteria(neighborGV, neighborID);
            }
        }

        totalColor *= smoothstep(1.5, 0.5, length(uv));

        gl_FragColor = vec4(totalColor, 1.0);
    }
`;
function init() {
    const canvas = document.getElementById('glcanvas');
    const gl = canvas.getContext('webgl');
    if (!gl) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const vs = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uiNutri = document.getElementById('nutrientes'); 
    const uiTemp = document.getElementById('temperatura'); 
    const uiZoom = document.getElementById('zoom');       
    const uiTox = document.getElementById('toxicidad');   

    const uResLoc = gl.getUniformLocation(program, "u_resolution");
    const uTimeLoc = gl.getUniformLocation(program, "u_time");
    const uNutriLoc = gl.getUniformLocation(program, "u_nutrients");
    const uZoomLoc = gl.getUniformLocation(program, "u_zoom");
    const uToxLoc = gl.getUniformLocation(program, "u_toxic");
    const uSpeedLoc = gl.getUniformLocation(program, "u_speed");

    function render(now) {
        now *= 0.001;

        gl.clearColor(0,0,0,1);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform2f(uResLoc, canvas.width, canvas.height);
        gl.uniform1f(uTimeLoc, now);

        if(uiNutri) gl.uniform1f(uNutriLoc, parseFloat(uiNutri.value));
        if(uiZoom) gl.uniform1f(uZoomLoc, parseFloat(uiZoom.value));
        if(uiTox) gl.uniform1f(uToxLoc, parseFloat(uiTox.value));
        if(uiTemp) gl.uniform1f(uSpeedLoc, parseFloat(uiTemp.value));

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
}

function createShader(gl, type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
        return null;
    }
    return s;
}

window.onload = init;
window.addEventListener('resize', () => {
    const c = document.getElementById('glcanvas');
    c.width = window.innerWidth;
    c.height = window.innerHeight;
});