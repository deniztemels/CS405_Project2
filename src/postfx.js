import * as THREE from 'three/webgpu';
import { pass, uniform, mix, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

export function createPostFX(renderer, scene, camera) {
  const PipelineClass = THREE.RenderPipeline || THREE.PostProcessing;
  const pipeline = new PipelineClass(renderer);

  const scenePass = pass(scene, camera);
  const sceneColor = scenePass.getTextureNode('output');
  const bloomNode = bloom(sceneColor, 0.5, 0.2, 0.9);
  const flash = uniform(0);

  const hitTint = vec4(1, 0.08, 0.05, 1);
  pipeline.outputNode = mix(sceneColor.add(bloomNode), hitTint, flash.mul(0.5));

  return { pipeline, flash };
}
