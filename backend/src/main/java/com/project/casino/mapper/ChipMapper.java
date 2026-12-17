package com.project.casino.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.ChipTransactionDto;

public interface ChipMapper {
    int addChipBalance(@Param("userId") Long userId, @Param("amount") Long amount);

    int subtractChipBalance(@Param("userId") Long userId, @Param("amount") Long amount);

    int insertChipTransaction(ChipTransactionDto tx);

    List<ChipTransactionDto> findTransactionsByUserId(@Param("userId") Long userId);

    int countTodayDailyBonus(@Param("userId") Long userId);

    int countTodayCharge(@Param("userId") Long userId);

    long sumTodayExchange(@Param("userId") Long userId);
    
    Map<String, Object> selectTodayMissionStats(@Param("userId") Long userId);

    int countTodayClaimedMission(@Param("userId") Long userId, @Param("missionCode") String missionCode);
}