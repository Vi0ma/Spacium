package com.spacium.optimization;

import com.spacium.geometry.Geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.*;
import com.spacium.optimization.domain.PackingModel.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import java.util.*;
import static org.assertj.core.api.Assertions.*;

class PackingTest {
    final ExtremePointPacker engine=new ExtremePointPacker();
    Space space=new Space(new Size(1000,1000,1000),10000);
    Box box(int id,int w,int h,int d) {return new Box(new UUID(0,id),"Box "+id,"SKU-"+id,new Size(w,h,d),100,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(0,0,0));}
    Box flags(Box b,boolean stackable,boolean fragile,boolean locked) {return new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),stackable,fragile,b.orientation(),b.position(),locked,false);}
    Box rotations(Box b,Set<Orientation> allowed) {return new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),allowed,b.stackable(),b.fragile(),b.orientation(),b.position());}
    @Test void oneFitsAtOriginAndMetricsAreCalculated() {
        var r=engine.pack(space,List.of(box(1,200,300,400)));
        assertThat(r.placements()).hasSize(1); assertThat(r.placements().getFirst().position()).isEqualTo(new Position(0,0,0));
        assertThat(r.metrics().usedVolumeMm3()).isEqualTo(24000000);assertThat(r.metrics().utilizationPercent()).isEqualTo(2.4);
        assertThat(r.metrics().loadedWeightGrams()).isEqualTo(100);assertThat(r.validation().valid()).isTrue();
    }
    @Test void exactBoundaryAndFaceContactAreValid() {
        var r=engine.pack(new Space(new Size(200,100,100),200),List.of(box(1,100,100,100),box(2,100,100,100)));
        assertThat(r.metrics().utilizationPercent()).isEqualTo(100); assertThat(r.placements()).hasSize(2);
        assertThat(Geometry.overlaps(r.placements().get(0),r.placements().get(1))).isFalse();
    }
    @Test void cannotFitAndTooHeavyHaveReasons() {
        var r=engine.pack(new Space(new Size(100,100,100),150),List.of(box(1,100,100,100),box(2,90,90,90),box(3,200,100,100)));
        assertThat(r.placements()).hasSize(1);
        assertThat(r.unplaced()).extracting(Unplaced::reason).contains(Reason.OVERSIZED,Reason.WEIGHT_CAPACITY);
        assertThat(r.metrics().remainingWeightGrams()).isEqualTo(50);
    }
    @Test void noCandidateIsNotClaimedMathematicallyImpossible() {
        var r=engine.pack(new Space(new Size(100,100,100),10000),List.of(box(1,100,100,100),box(2,100,100,100)));
        assertThat(r.unplaced().getFirst().reason()).isEqualTo(Reason.NO_VALID_CANDIDATE);
    }
    @Test void onlyAllowedRotationsAreUsed() {
        Box b=rotations(box(1,200,100,100),Set.of(Orientation.YXZ));
        var r=engine.pack(new Space(new Size(100,200,100),1000),List.of(b));
        assertThat(r.placements().getFirst().orientation()).isEqualTo(Orientation.YXZ);
        assertThat(engine.pack(new Space(new Size(100,200,100),1000),List.of(box(1,200,100,100))).unplaced()).hasSize(1);
    }
    @Test void symmetricOrientationsAreDeduplicated() {
        assertThat(engine.orientations(rotations(box(1,100,100,100),EnumSet.allOf(Orientation.class)))).hasSize(1);
        assertThat(engine.orientations(rotations(box(1,100,200,100),EnumSet.allOf(Orientation.class)))).hasSize(3);
        assertThat(engine.orientations(rotations(box(1,100,200,300),EnumSet.allOf(Orientation.class)))).hasSize(6);
    }
    @Test void orientationSerializationOrderIsCanonicalRegardlessOfSetImplementation() {
        var unordered=new HashSet<>(List.of(Orientation.ZYX,Orientation.XZY,Orientation.XYZ));
        assertThat(new ArrayList<>(rotations(box(1,100,200,300),unordered).allowedOrientations())).containsExactly(Orientation.XYZ,Orientation.XZY,Orientation.ZYX);
        unordered.clear();
        assertThat(Geometry.canonicalOrientations(Set.of(Orientation.ZYX,Orientation.XYZ))).containsExactly(Orientation.XYZ,Orientation.ZYX);
    }
    @Test void lockedObjectsStayExactlyFixed() {
        Box locked=flags(box(1,200,200,200).at(new Position(300,0,400),Orientation.XYZ),true,false,true);
        var r=engine.pack(space,List.of(box(2,100,100,100),locked));
        assertThat(r.placements()).contains(locked); assertThat(r.validation().valid()).isTrue();
    }
    @Test void invalidLockedOverlapBoundsWeightAndFloatingAreRejected() {
        Box locked=flags(box(1,200,200,200),true,false,true);
        for(List<Box> input:List.of(
            List.of(locked,flags(box(2,200,200,200),true,false,true)),
            List.of(locked.at(new Position(950,0,0),Orientation.XYZ)),
            List.of(locked.at(new Position(0,200,0),Orientation.XYZ))))
            assertThatThrownBy(()->engine.pack(space,input)).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("Invalid locked arrangement");
        assertThatThrownBy(()->engine.pack(new Space(space.size(),50),List.of(locked))).hasMessageContaining("Invalid locked arrangement");
    }
    @Test void canStackOnOneCompleteSupport() {
        var r=engine.pack(new Space(new Size(100,200,100),1000),List.of(box(1,100,100,100),box(2,100,100,100)));
        assertThat(r.placements()).hasSize(2);assertThat(r.placements().get(1).position().y()).isEqualTo(100);
    }
    @Test void floatingPartialAndBridgingSupportAreRejected() {
        Box bottom=box(1,100,100,100),top=box(2,200,100,100).at(new Position(0,100,0),Orientation.XYZ);
        assertThat(Geometry.validate(space,List.of(top))).anyMatch(s->s.contains("support"));
        assertThat(Geometry.validate(space,List.of(bottom,top))).anyMatch(s->s.contains("support"));
        assertThat(Geometry.validate(space,List.of(bottom,box(3,100,100,100).at(new Position(100,0,0),Orientation.XYZ),top))).anyMatch(s->s.contains("support"));
    }
    @Test void nonStackableAndFragileDoNotSupportOthers() {
        for(Box bottom:List.of(flags(box(1,100,100,100),false,false,false),flags(box(1,100,100,100),true,true,false))) {
            var r=engine.pack(new Space(new Size(100,200,100),1000),List.of(bottom,box(2,100,100,100)));
            assertThat(r.placements()).hasSize(1); assertThat(r.unplaced()).hasSize(1);
        }
    }
    @Test void fragileObjectsMustRemainOnFloor() {
        Box fragile=flags(box(2,100,100,100),true,true,false).at(new Position(0,100,0),Orientation.XYZ);
        assertThat(Geometry.validate(space,List.of(box(1,100,100,100),fragile))).anyMatch(e->e.contains("fragile"));
    }
    @Test void unlockedOverlapsAndInvalidCurrentPositionsAreRepacked() {
        var r=engine.pack(space,List.of(box(1,200,200,200).at(new Position(-50,9999,9999),Orientation.XYZ),box(2,200,200,200)));
        assertThat(r.placements()).hasSize(2);assertThat(r.validation().valid()).isTrue();
    }
    @Test void repeatedAndShuffledInputsAreDeterministicAndIdsDistinct() {
        var input=new ArrayList<>(List.of(box(3,300,200,100),box(1,300,200,100),box(2,300,200,100)));
        var a=engine.pack(space,input);Collections.reverse(input);var b=engine.pack(space,input);
        assertThat(a.placements()).isEqualTo(b.placements());assertThat(a.metrics()).isEqualTo(b.metrics());
        assertThat(a.placements()).extracting(Box::id).doesNotHaveDuplicates().hasSize(3);
    }
    @Test void quantitiesExpandIntoReproducibleDistinctInstances() {
        var batches=List.of(new Batch(box(1,100,100,100),5));
        var a=engine.expand(List.of(),batches);assertThat(a).isEqualTo(engine.expand(List.of(),batches));
        assertThat(a).extracting(Box::id).doesNotHaveDuplicates().hasSize(5);
        assertThat(engine.pack(space,a).placements()).hasSize(5);
        assertThatThrownBy(()->engine.expand(List.of(),List.of(new Batch(box(1,1,1,1),501)))).isInstanceOf(IllegalArgumentException.class);
    }
    @Test void invalidDimensionsAndDuplicatesAreRejectedBeforeSearching() {
        for(Box b:List.of(box(1,0,1,1),box(1,-1,1,1))) assertThatThrownBy(()->engine.pack(space,List.of(b))).hasMessageContaining("dimensions");
        assertThatThrownBy(()->engine.pack(new Space(new Size(0,1,1),1),List.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(()->engine.pack(space,List.of(box(1,1,1,1),box(1,1,1,1)))).hasMessageContaining("duplicate");
    }
    @Test void emptyInventoryIsAValidZeroResult() {var r=engine.pack(space,List.of());assertThat(r.metrics().placedCount()).isZero();assertThat(r.metrics().utilizationPercent()).isZero();assertThat(r.validation().valid()).isTrue();}
    @Test void searchBudgetIsBoundedAndReported() {
        var r=new ExtremePointPacker(1,1).pack(space,List.of(box(1,100,100,100),box(2,100,100,100),box(3,100,100,100)));
        assertThat(r.evaluatedCandidates()).isLessThanOrEqualTo(1);assertThat(r.searchLimited()).isTrue();
        assertThat(r.unplaced()).anyMatch(u->u.reason()==Reason.SEARCH_BUDGET);assertThat(r.validation().valid()).isTrue();
    }
    @Test void independentValidatorRejectsLostObjectsAndChangedLocks() {
        Box b=flags(box(1,100,100,100),true,false,true);var validator=new SolutionValidator();
        assertThat(validator.validate(space,List.of(b),List.of(),List.of()).valid()).isFalse();
        assertThat(validator.validate(space,List.of(b),List.of(b.at(new Position(100,0,0),Orientation.XYZ)),List.of()).valid()).isFalse();
    }
    @Test void largeVolumesDoNotOverflow() {
        var r=engine.pack(new Space(new Size(1000000,1000000,1000000),1000),List.of(box(1,1000000,1000000,1000000)));
        assertThat(r.metrics().usedVolumeMm3()).isEqualTo(1000000000000000000L);assertThat(r.metrics().utilizationPercent()).isEqualTo(100);
    }
    @ParameterizedTest @ValueSource(ints={5,20,50,100})
    void measuredLaptopDatasets(int count) {
        var inventory=new ArrayList<Box>();
        for(int i=1;i<=count;i++) inventory.add(rotations(box(i,200+(i%5)*50,150+(i%3)*50,200+(i%7)*30),EnumSet.allOf(Orientation.class)));
        var r=engine.pack(new Space(new Size(2400,2600,6000),1000000),inventory);
        assertThat(r.validation().valid()).isTrue();assertThat(r.placements().size()+r.unplaced().size()).isEqualTo(count);
        System.out.printf(Locale.ROOT,"PACKING_BENCHMARK count=%d placed=%d unplaced=%d elapsedMs=%.3f utilization=%.4f evaluated=%d%n",count,r.metrics().placedCount(),r.metrics().unplacedCount(),r.executionTimeMs(),r.metrics().utilizationPercent(),r.evaluatedCandidates());
    }
    @Test void generatedMixedDatasetsAlwaysPassIndependentValidation() {
        var random=new Random(42);
        for(int run=0;run<20;run++) {
            var inventory=new ArrayList<Box>();
            for(int i=1;i<=30;i++) inventory.add(flags(rotations(box(i,100+random.nextInt(400),100+random.nextInt(400),100+random.nextInt(400)),EnumSet.allOf(Orientation.class)),random.nextBoolean(),random.nextInt(5)==0,false));
            var r=engine.pack(space,inventory);
            assertThat(new SolutionValidator().validate(space,inventory,r.placements(),r.unplaced()).valid()).isTrue();
        }
    }
}
