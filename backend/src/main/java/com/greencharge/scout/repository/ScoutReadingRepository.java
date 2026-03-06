package com.greencharge.scout.repository;

import com.greencharge.scout.entity.ScoutReading;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface ScoutReadingRepository extends JpaRepository<ScoutReading, Long> {

    List<ScoutReading> findByLocationIdOrderByTimestampDesc(String locationId, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT sr FROM ScoutReading sr WHERE sr.locationId = :locationId AND sr.timestamp >= :since ORDER BY sr.timestamp DESC")
    List<ScoutReading> findRecentByLocation(String locationId, Instant since);

    List<ScoutReading> findByTimestampAfterOrderByTimestampDesc(Instant since, org.springframework.data.domain.Pageable pageable);
}
