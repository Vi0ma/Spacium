package com.spacium.furniture;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.geometry.Geometry.Box;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.tenant.TenantContext;
import com.spacium.identity.IdentityService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.nio.file.*;
import java.io.*;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.Semaphore;
import java.security.MessageDigest;
import javax.imageio.ImageIO;

@Service @Transactional(rollbackFor=IOException.class)
public class FurnitureAssets {
 private final FurnitureAssetRepository repository;private final IdentityService identities;private final JdbcTemplate db;
 private final Path bundleRoot,uploadRoot;private final long maxBytes,quotaBytes;private final GlbInspector inspector;
 @Value("${spacium.assets.scene.max-instances:100}") private int maxInstances=100;
 @Value("${spacium.assets.scene.max-unique-models:24}") private int maxUnique=24;
 @Value("${spacium.assets.scene.max-triangles:2000000}") private int maxSceneTriangles=2000000;
 @Value("${spacium.assets.scene.max-texture-pixels:67108864}") private long maxScenePixels=67108864L;
 @Value("${spacium.assets.scene.max-draw-calls:2000}") private int maxDrawCalls=2000;
 @Value("${spacium.assets.scene.max-memory-bytes:268435456}") private long maxSceneMemory=268435456L;
 private final Map<UUID,GlbInspector.Info> legacyInfo=new java.util.concurrent.ConcurrentHashMap<>();
 private final Map<UUID,Furniture.View> bundled=new LinkedHashMap<>();private final Semaphore importing=new Semaphore(2,true);
 public FurnitureAssets(FurnitureAssetRepository repository,IdentityService identities,JdbcTemplate db,ObjectMapper mapper,
  @Value("${spacium.assets.bundle-root:}") String bundle,@Value("${spacium.assets.upload-root:.local/assets/furniture}") String uploads,
  @Value("${spacium.assets.max-file-bytes:26214400}") long maxBytes,@Value("${spacium.assets.organization-quota-bytes:536870912}") long quotaBytes)throws IOException {
  this.repository=repository;this.identities=identities;this.db=db;this.maxBytes=maxBytes;this.quotaBytes=quotaBytes;this.inspector=new GlbInspector(mapper);
  this.bundleRoot=(bundle.isBlank()?(Files.isDirectory(Path.of("backend/assets/bundled"))?Path.of("backend/assets/bundled"):Path.of("assets/bundled")):Path.of(bundle)).toAbsolutePath().normalize();this.uploadRoot=Path.of(uploads).toAbsolutePath().normalize();Files.createDirectories(uploadRoot);
  if(Files.exists(bundleRoot.resolve("manifest.json")))for(var row:mapper.readTree(Files.readAllBytes(bundleRoot.resolve("manifest.json")))) {
   UUID id=UUID.fromString(row.path("id").asText());Path path=bundleRoot.resolve(id.toString()).resolve("model.glb");byte[] bytes=Files.readAllBytes(path);if(!sha(bytes).equals(row.path("sha256").asText()))throw new IOException("Bundled model checksum mismatch: "+id);
   var info=inspector.inspect(bytes,26214400L);var size=info.nativeDimensionsMm();var template=new Furniture.Template(row.path("name").asText(),row.path("category").asText(),"CC0 Poly Haven model. Verify configured planning dimensions/weight before use.",size,new ShapeGeometry.BoxShape(size.width(),size.height(),size.depth()),1000);
   bundled.put(id,new Furniture.View(id,template,info,bytes.length,sha(bytes),true,"Poly Haven","Realistic",row.path("sourceUrl").asText(),"CC0-1.0",modelUrl(id),thumbnailUrl(id),0));
  }
 }
 private static String modelUrl(UUID id){return "/api/furniture/"+id+"/model";}
 private static String thumbnailUrl(UUID id){return "/api/furniture/"+id+"/thumbnail";}
 public static String sha(byte[] bytes){try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));}catch(Exception e){throw new IllegalStateException(e);}}
 @Transactional(readOnly=true) public List<Furniture.View> list(){var result=new ArrayList<>(bundled.values());repository.findAllByTenantIdOrderByUpdatedAtDesc(TenantContext.tenant()).stream().filter(e->!e.definition.archived()).map(this::view).forEach(result::add);return result;}
 @Transactional(readOnly=true) public Furniture.View get(UUID id){return bundled.containsKey(id)?bundled.get(id):view(require(id));}
 public record Limits(long maxFileBytes,long organizationQuotaBytes,long usedBytes,int maxTriangles,int maxVertices,int maxTexturePixels,int maxFurnitureInstances,int maxUniqueModels,int maxSceneTriangles,long maxSceneTexturePixels,long maxSceneMemoryBytes,int maxSceneDrawCalls) {}
 @Transactional(readOnly=true) public Limits limits(){return new Limits(maxBytes,quotaBytes,used(),GlbInspector.MAX_TRIANGLES,GlbInspector.MAX_VERTICES,GlbInspector.MAX_TEXTURE_PIXELS,maxInstances,maxUnique,maxSceneTriangles,maxScenePixels,maxSceneMemory,maxDrawCalls);}
 private long used(){return repository.findAllByTenantIdOrderByUpdatedAtDesc(TenantContext.tenant()).stream().mapToLong(e->e.definition.storageBytes()>0?e.definition.storageBytes():e.definition.bytes()).sum();}
 public Furniture.View upload(MultipartFile file,Furniture.Template template,MultipartFile thumbnail)throws IOException {return upload(file,template,thumbnail,Map.of());}
 public Furniture.View upload(MultipartFile file,Furniture.Template template,MultipartFile thumbnail,Map<String,MultipartFile> derivatives)throws IOException {
  TenantContext.edit();if(!importing.tryAcquire())throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Two model imports are already processing; retry shortly");
  try {
   if(file.getOriginalFilename()==null||!file.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".glb"))throw new IllegalArgumentException("Select a .glb file");
   if(file.getSize()>maxBytes)throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Model exceeds configured "+maxBytes+" byte limit");
   var errors=Furniture.validate(template);if(!errors.isEmpty())throw new IllegalArgumentException(String.join("; ",errors));byte[] bytes=file.getBytes();var originalInfo=inspector.inspectSource(bytes,maxBytes);var variants=new LinkedHashMap<String,Furniture.Variant>();var variantBytes=new LinkedHashMap<String,byte[]>();long variantStorage=0;
   for(var part:derivatives.entrySet()){if(!Set.of("quality","balanced","performance").contains(part.getKey()))throw new IllegalArgumentException("Unsupported rendering variant");if(part.getValue().getSize()>maxBytes)throw new IllegalArgumentException("Rendering variant exceeds file limit");byte[] output=part.getValue().getBytes();var result=inspector.inspect(output,Math.min(maxBytes,26214400L));for(int axis=0;axis<3;axis++){double epsilon=(originalInfo.maximum()[axis]-originalInfo.minimum()[axis])*.01+.00001;if(Math.abs(result.minimum()[axis]-originalInfo.minimum()[axis])>epsilon||Math.abs(result.maximum()[axis]-originalInfo.maximum()[axis])>epsilon)throw new IllegalArgumentException("Rendering variant changed source bounds beyond the conservative 1% verification tolerance");}variants.put(part.getKey(),new Furniture.Variant(result,output.length,sha(output)));variantBytes.put(part.getKey(),output);variantStorage+=output.length;}
   boolean renderable=true;GlbInspector.Info info;try{info=variants.containsKey("balanced")?variants.get("balanced").model():inspector.inspect(bytes,Math.min(maxBytes,26214400L));}catch(IllegalArgumentException ex){info=originalInfo;renderable=false;}
   var processing=new Furniture.Processing(originalInfo,bytes.length,sha(bytes),variants,renderable,renderable?(variants.isEmpty()?"ORIGINAL_RENDERABLE":"VALIDATED_DERIVATIVES"):"ORIGINAL_ONLY");
   byte[] thumb=thumbnail==null?null:thumbnail.getBytes();if(thumb!=null){if(thumb.length>1048576||thumb.length<8||thumb[0]!=(byte)0x89||thumb[1]!='P'||thumb[2]!='N'||thumb[3]!='G')throw new IllegalArgumentException("Thumbnail must be a PNG under 1 MiB");try(var input=ImageIO.createImageInputStream(new ByteArrayInputStream(thumb))){var readers=ImageIO.getImageReaders(input);if(!readers.hasNext())throw new IllegalArgumentException("Invalid thumbnail");var reader=readers.next();try{reader.setInput(input);if(reader.getWidth(0)>1024||reader.getHeight(0)>1024||reader.read(0)==null)throw new IllegalArgumentException("Thumbnail must be at most 1024x1024");}finally{reader.dispose();}}}
   UUID tenant=TenantContext.tenant();db.queryForObject("SELECT pg_advisory_xact_lock(?)",Object.class,tenant.getMostSignificantBits()^tenant.getLeastSignificantBits());if(repository.findAllByTenantIdOrderByUpdatedAtDesc(tenant).size()>=200)throw new IllegalArgumentException("At most 200 uploaded assets per organization, including retained archives");if(used()+bytes.length+variantStorage+(thumb==null?0:thumb.length)>quotaBytes)throw new IllegalArgumentException("Organization asset storage quota exceeded; archived assets still retain their binaries");
   var e=new FurnitureAssetEntity();e.id=UUID.randomUUID();e.tenantId=tenant;e.createdAt=Instant.now();e.updatedAt=e.createdAt;e.definition=new Furniture.Stored(template,originalInfo,bytes.length,bytes.length+variantStorage+(thumb==null?0:thumb.length),sha(bytes),false,thumb!=null,processing);
   Path dir=directory(e);Files.createDirectories(dir.getParent());Files.createDirectory(dir);   org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization(){@Override public void afterCompletion(int status){if(status!=STATUS_COMMITTED)try{Files.deleteIfExists(dir.resolve("thumbnail.png"));Files.deleteIfExists(dir.resolve("original.glb"));for(String level:List.of("quality","balanced","performance"))Files.deleteIfExists(dir.resolve(level+".glb"));Files.deleteIfExists(dir);}catch(IOException ex){java.util.logging.Logger.getLogger(FurnitureAssets.class.getName()).warning("Uncommitted asset cleanup failed for generated UUID "+e.id);}}});
   Files.write(dir.resolve("original.glb"),bytes,StandardOpenOption.CREATE_NEW);for(var part:variantBytes.entrySet())Files.write(dir.resolve(part.getKey()+".glb"),part.getValue(),StandardOpenOption.CREATE_NEW);if(thumb!=null)Files.write(dir.resolve("thumbnail.png"),thumb,StandardOpenOption.CREATE_NEW);
   repository.saveAndFlush(e);identities.audit("FURNITURE_IMPORTED",e.id);return view(e);
  }finally{importing.release();}
 }
 public Furniture.View update(UUID id,Furniture.Write data){TenantContext.edit();var e=require(id);check(e,data.version());var errors=Furniture.validate(data.template());if(!errors.isEmpty())throw new IllegalArgumentException(String.join("; ",errors));var d=e.definition;e.definition=new Furniture.Stored(data.template(),d.model(),d.bytes(),d.storageBytes(),d.sha256(),d.archived(),d.thumbnail(),d.processing());e.updatedAt=Instant.now();repository.saveAndFlush(e);identities.audit("FURNITURE_CALIBRATED",id);return view(e);}
 public void archive(UUID id,long version){TenantContext.edit();var e=require(id);check(e,version);var d=e.definition;e.definition=new Furniture.Stored(d.template(),d.model(),d.bytes(),d.storageBytes(),d.sha256(),true,d.thumbnail(),d.processing());e.updatedAt=Instant.now();repository.saveAndFlush(e);identities.audit("FURNITURE_ARCHIVED",id);}
 private static void check(FurnitureAssetEntity e,long version){if(e.version!=version)throw new ResponseStatusException(HttpStatus.CONFLICT,"Furniture template changed. Reload before saving.");}
 @Transactional(readOnly=true) public Path file(UUID id,boolean thumbnail){if(bundled.containsKey(id)){Path p=bundleRoot.resolve(id.toString()).resolve(thumbnail?"thumbnail.png":"model.glb");if(!Files.isRegularFile(p))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Bundled asset file unavailable");return p;}var e=require(id);Path p=directory(e).resolve(thumbnail?"thumbnail.png":e.definition.processing()==null?"model.glb":e.definition.processing().variants().containsKey("balanced")?"balanced.glb":e.definition.processing().renderable()?"original.glb":"unavailable.glb");if(!Files.isRegularFile(p))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Stored model file unavailable; restore the asset directory from backup");return p;}
 @Transactional(readOnly=true) public Path original(UUID id){if(bundled.containsKey(id))return file(id,false);var e=require(id);Path p=directory(e).resolve(e.definition.processing()==null?"model.glb":"original.glb");if(!Files.isRegularFile(p))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Original model unavailable");return p;}
 @Transactional(readOnly=true) public Path variant(UUID id,String level){if(!Set.of("quality","balanced","performance").contains(level))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Unknown rendering variant");if(bundled.containsKey(id))return file(id,false);var e=require(id);if(e.definition.processing()==null)return file(id,false);if(!e.definition.processing().renderable())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Original retained; no validated rendering variant is available");Path result=e.definition.processing().variants().containsKey(level)?directory(e).resolve(level+".glb"):file(id,false);if(!Files.isRegularFile(result))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Rendering variant unavailable; restore the asset directory from backup");return result;}
 private Path directory(FurnitureAssetEntity e){Path p=uploadRoot.resolve(e.tenantId.toString()).resolve(e.id.toString()).normalize();if(!p.startsWith(uploadRoot))throw new IllegalStateException("Invalid generated storage path");return p;}
 private FurnitureAssetEntity require(UUID id){return repository.findByIdAndTenantId(id,TenantContext.tenant()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Furniture asset not found"));}
 private Furniture.View view(FurnitureAssetEntity e){var d=e.definition;return new Furniture.View(e.id,d.template(),d.model(),d.bytes(),d.sha256(),false,"Organization upload","Imported","","USER_SUPPLIED",modelUrl(e.id),d.thumbnail()?thumbnailUrl(e.id):null,e.version,d.processing());}
 @Transactional(readOnly=true) public void validateInstances(List<Box> boxes){var unique=new HashMap<UUID,Furniture.View>();long triangles=0,pixels=0,bytes=0,memory=0,drawCalls=0;int count=0;for(var b:boxes)if(b.furniture()!=null){count++;UUID id=b.furniture().assetId();var asset=unique.get(id);if(asset==null){asset=get(id);if(asset.processing()!=null&&!asset.processing().renderable())throw new IllegalArgumentException("Furniture original is retained but needs a validated rendering variant before placement");file(id,false);unique.put(id,asset);var info=asset.processing()!=null&&asset.processing().variants().containsKey("balanced")?asset.processing().variants().get("balanced").model():asset.model();if(info.texturePixels()==0){info=legacyInfo.computeIfAbsent(id,key->{try{return inspector.inspect(Files.readAllBytes(file(key,false)),maxBytes);}catch(IOException ex){throw new IllegalArgumentException("Furniture model file could not be inspected",ex);}});}pixels+=info.texturePixels();bytes+=asset.bytes();memory+=(long)info.vertices()*48+(long)info.triangles()*12+info.texturePixels()*16/3;}drawCalls+=asset.processing()!=null&&asset.processing().variants().containsKey("balanced")?asset.processing().variants().get("balanced").model().meshes():asset.model().meshes();triangles+=asset.processing()!=null&&asset.processing().variants().containsKey("balanced")?asset.processing().variants().get("balanced").model().triangles():asset.model().triangles();}if(count>maxInstances||unique.size()>maxUnique||triangles>maxSceneTriangles||pixels>maxScenePixels||memory>maxSceneMemory||drawCalls>maxDrawCalls||bytes>134217728L)throw new IllegalArgumentException("Furniture inventory exceeds the configured scene instance, triangle, texture or memory budget. Reduce the scene complexity before saving or optimizing.");}
}
