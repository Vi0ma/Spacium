package com.spacium.optimization;

import com.spacium.geometry.*;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.*;
import com.spacium.optimization.domain.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import java.util.*;
import static com.spacium.geometry.FootprintsTest.*;
import static org.assertj.core.api.Assertions.*;

class MixedPackingTest {
    final ExtremePointPacker engine=new ExtremePointPacker();
    final Space space=new Space(new Size(2400,2000,6000),1000000);
    Definition shape(int i){return switch(i%4){case 0->new BoxShape(150,200,150);case 1->new Cylinder(100,200,16);case 2->new Prism(List.of(new Vertex(0,0),new Vertex(300,0),new Vertex(0,300)),200,true);default->new ExtrudedPolygon(L,200,true);};}
    @Test void lockedLRecessIsDiscoveredByActualOptimizer(){var l=object(1,new ExtrudedPolygon(L,100,true),0,0,0,true);var b=object(2,new BoxShape(150,100,150),0,0,0,false);var r=engine.pack(new Space(new Size(600,100,600),1000),List.of(l,b));assertThat(r.placements()).hasSize(2).contains(l);assertThat(r.placements().get(1).position()).isEqualTo(new Position(200,0,200));assertThat(r.validation().valid()).isTrue();}
    @ParameterizedTest @ValueSource(ints={0,1,2,3}) void eachGeometryReallyPacks(int type){var inventory=List.of(object(1,shape(type),0,0,0,false),object(2,shape(type),0,0,0,false));var r=engine.pack(space,inventory);assertThat(r.placements()).hasSize(2);assertThat(Geometry.validate(space,r.placements())).isEmpty();assertThat(r.metrics().usedVolumeMm3()).isCloseTo(2*ShapeGeometry.volume(shape(type)),within(.0001));}
    @Test void completeIdentityAndUnplacedInventoryArePreserved(){var input=List.of(object(1,new Cylinder(100,100,16),0,0,0,false),object(2,new ExtrudedPolygon(L,100,true),0,0,0,false));var r=engine.pack(new Space(new Size(200,100,200),1000),input);assertThat(r.placements()).hasSize(1);assertThat(r.unplaced()).hasSize(1);assertThat(new SolutionValidator().validate(new Space(new Size(200,100,200),1000),input,r.placements(),r.unplaced()).valid()).isTrue();assertThat(r.unplaced().getFirst().object().geometry()).isEqualTo(input.get(1).geometry());}
    @Test void squareEnvelopeDoesNotDeduplicateDifferentYawFootprints(){assertThat(engine.orientations(object(1,new ExtrudedPolygon(L,100,true),0,0,0,false))).containsExactly(Orientation.XYZ,Orientation.ZYX);}
    @Test void yawRequiredToFitAndUnsupportedTiltRejected(){var g=new Prism(List.of(new Vertex(0,0),new Vertex(600,0),new Vertex(0,200)),100,true);var b=object(1,g,0,0,0,false);var r=engine.pack(new Space(new Size(200,100,600),1000),List.of(b));assertThat(r.placements().getFirst().orientation()).isEqualTo(Orientation.ZYX);var tilted=b.at(new Position(0,0,0),Orientation.XZY);assertThatThrownBy(()->engine.pack(space,List.of(tilted))).hasMessageContaining("upright");}
    @Test void customCannotStackOrSupportAndPayloadIsEnforced(){var a=object(1,new Cylinder(100,100,16),0,0,0,true);var b=object(2,new BoxShape(200,100,200),0,0,0,false);var r=engine.pack(new Space(new Size(200,200,200),1000),List.of(a,b));assertThat(r.placements()).containsExactly(a);assertThat(r.unplaced()).hasSize(1);assertThat(engine.pack(new Space(space.size(),100),List.of(a,b)).unplaced().getFirst().reason()).isEqualTo(PackingModel.Reason.WEIGHT_CAPACITY);}
    @Test void mixedAndShuffledInputsAreDeterministic(){var input=new ArrayList<Box>();for(int i=1;i<=10;i++)input.add(object(i,shape(i),0,0,0,false));var a=engine.pack(space,input);Collections.reverse(input);var b=engine.pack(space,input);assertThat(a.placements()).isEqualTo(b.placements());assertThat(a.unplaced()).isEqualTo(b.unplaced());assertThat(a.evaluatedCandidates()).isEqualTo(b.evaluatedCandidates());assertThat(a.generatedCandidates()).isEqualTo(b.generatedCandidates());}
    @ParameterizedTest @ValueSource(ints={10,25,50,100}) void measuredMixedDatasets(int count){var input=new ArrayList<Box>();for(int i=1;i<=count;i++)input.add(object(i,shape(i),0,0,0,i==1));var r=engine.pack(space,input);assertThat(r.validation().valid()).isTrue();assertThat(r.placements().size()+r.unplaced().size()).isEqualTo(count);System.out.printf(Locale.ROOT,"MIXED_BENCHMARK count=%d placed=%d timeMs=%.3f generated=%d evaluated=%d collisions=%d utilization=%.6f limited=%s%n",count,r.placements().size(),r.executionTimeMs(),r.generatedCandidates(),r.evaluatedCandidates(),r.collisionChecks(),r.metrics().utilizationPercent(),r.searchLimited());}
}
